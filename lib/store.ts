import { createClient } from '@/lib/supabase/client'
import { isAdminEmail } from '@/lib/auth'

export type AnnouncementTag = 'Info' | 'Update' | 'Event'

export type Announcement = {
  id: string
  title: string
  body: string
  tag: AnnouncementTag
  link: string | null
  active: boolean
  pinned: boolean
  expiresAt: string | null
  createdAt: string
}

export type AnnouncementInput = {
  title: string
  body: string
  tag: AnnouncementTag
  link: string | null
  active: boolean
  pinned: boolean
  expiresAt: string | null
}

export type PollStatus = 'active' | 'closed'

export type PollOption = {
  id: string
  label: string
  genre: string
  notes: string
  added: boolean
}

export type Poll = {
  id: string
  question: string
  status: PollStatus
  closesAt: string | null
  createdAt: string
  options: PollOption[]
}

export type PollOptionInput = { label: string; genre: string; notes: string }

export type PollInput = {
  question: string
  status: PollStatus
  closesAt: string | null
  options: PollOptionInput[]
}

export type PollTallies = Record<string, Record<string, number>>

const LOCAL_KEY = 'lornet-games:v1'
const FAVORITES_KEY = 'lornet-games:favorites:v1'
const RECENT_KEY = 'lornet-games:recent:v1'
const CHANGE_EVENT = 'lornet-games:store-change'
const REQUEST_TIMEOUT = 1800

type LocalState = {
  announcements: Announcement[]
  polls: Poll[]
  votes: Record<string, Record<string, string>>
  favorites: Record<string, string[]>
}

type UnknownRecord = Record<string, unknown>

function seedState(): LocalState {
  return {
    announcements: [
      {
        id: 'sample-announcement-1',
        title: 'Welcome to Lornet Games',
        body: 'Instant-play games, zero downloads. Try a random pick, save your favourites, and vote for what we build next.',
        tag: 'Update',
        link: null,
        active: true,
        pinned: true,
        expiresAt: null,
        createdAt: '2027-01-01T12:00:00.000Z',
      },
    ],
    polls: [
      {
        id: 'sample-poll-1',
        question: 'Which game should we add next?',
        status: 'active',
        closesAt: null,
        createdAt: '2027-01-01T12:00:00.000Z',
        options: [
          { id: 'sample-opt-1', label: 'Laser Maze', genre: 'Puzzle', notes: 'Dodge shifting laser beams and reach the exit.', added: false },
          { id: 'sample-opt-2', label: 'Mini Golf Madness', genre: 'Sports', notes: 'Wacky courses with portals and moving walls.', added: false },
          { id: 'sample-opt-3', label: 'Ninja Reflex', genre: 'Action', notes: 'Quick-time dodging and slicing in one tap.', added: false },
          { id: 'sample-opt-4', label: 'Drift Kart 2D', genre: 'Racing', notes: 'Slide around corners to charge boosts.', added: false },
        ],
      },
    ],
    votes: {},
    favorites: {},
  }
}

function readLocal(): LocalState {
  if (typeof window === 'undefined') return seedState()
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY)
    if (!raw) return seedState()
    const parsed = JSON.parse(raw) as Partial<LocalState>
    return {
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : seedState().announcements,
      polls: Array.isArray(parsed.polls) ? parsed.polls : seedState().polls,
      votes: parsed.votes && typeof parsed.votes === 'object' ? parsed.votes : {},
      favorites: parsed.favorites && typeof parsed.favorites === 'object' ? parsed.favorites : {},
    }
  } catch {
    return seedState()
  }
}

function writeLocal(state: LocalState) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function sortAnnouncements(list: Announcement[]) {
  return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

function assertAdmin(actorEmail?: string | null) {
  if (!isAdminEmail(actorEmail)) throw new Error('Only the Lornet Games admin can do that.')
}

let cachedClient: ReturnType<typeof createClient> | null | undefined
let backendDownUntil = 0

function markBackendDown() {
  backendDownUntil = Date.now() + 60000
}

function getSupabase() {
  if (typeof window === 'undefined') return null
  if (Date.now() < backendDownUntil) return null
  if (cachedClient !== undefined) return cachedClient
  try {
    cachedClient = createClient()
    return cachedClient
  } catch {
    cachedClient = null
    return null
  }
}

function hasSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  )
}

function withTimeout<T>(promise: PromiseLike<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Backend timed out')), REQUEST_TIMEOUT)
    Promise.resolve(promise).then(
      (value) => { clearTimeout(timer); resolve(value) },
      (reason) => { clearTimeout(timer); reject(reason) },
    )
  })
}

function isPermissionError(error: unknown) {
  const value = error as { code?: string; status?: number; statusCode?: number } | null
  const status = value?.status ?? value?.statusCode
  return value?.code === '42501' || status === 401 || status === 403 || (error instanceof Error && /forbidden|permission/i.test(error.message))
}

function isLocalOnly() {
  return !hasSupabaseConfig() || !getSupabase()
}

function mapAnnouncement(row: UnknownRecord): Announcement {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    tag: (['Info', 'Update', 'Event'].includes(String(row.tag)) ? row.tag : 'Info') as AnnouncementTag,
    link: typeof row.link === 'string' && row.link ? row.link : null,
    active: Boolean(row.active),
    pinned: Boolean(row.pinned),
    expiresAt: typeof row.expires_at === 'string' ? row.expires_at : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  }
}

function mapPoll(row: UnknownRecord): Poll {
  const rawOptions = Array.isArray(row.options) ? (row.options as UnknownRecord[]) : []
  const options = rawOptions
    .map((option, index) => ({ option, index }))
    .sort((a, b) => Number(a.option.position ?? a.index) - Number(b.option.position ?? b.index))
    .map(({ option }) => ({
      id: String(option.id),
      label: String(option.label ?? ''),
      genre: String(option.genre ?? ''),
      notes: String(option.notes ?? ''),
      added: Boolean(option.added),
    }))
  return {
    id: String(row.id),
    question: String(row.question ?? ''),
    status: row.status === 'closed' ? 'closed' : 'active',
    closesAt: typeof row.closes_at === 'string' ? row.closes_at : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    options,
  }
}

export function isPollOpen(poll: Poll) {
  if (poll.status !== 'active') return false
  if (!poll.closesAt) return true
  return new Date(poll.closesAt).getTime() > Date.now()
}

export function announcementIsLive(announcement: Announcement) {
  if (!announcement.active) return false
  if (!announcement.expiresAt) return true
  return new Date(announcement.expiresAt).getTime() > Date.now()
}

export async function listAnnouncements(): Promise<Announcement[]> {
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase.from('games_announcements').select('id,title,body,tag,link,active,pinned,expires_at,created_at').order('created_at', { ascending: false }),
      )
      if (error) throw error
      return sortAnnouncements((data ?? []).map((row) => mapAnnouncement(row as UnknownRecord)))
    } catch {
      markBackendDown()
      // fall through to the local prototype store
    }
  }
  return sortAnnouncements(readLocal().announcements)
}

export async function createAnnouncement(input: AnnouncementInput, actorEmail?: string | null): Promise<Announcement> {
  assertAdmin(actorEmail)
  const title = input.title.trim()
  const body = input.body.trim()
  if (!title || !body) throw new Error('Add a title and message.')
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('games_announcements')
          .insert({ title, body, tag: input.tag, link: input.link?.trim() || null, active: input.active, pinned: input.pinned, expires_at: input.expiresAt || null })
          .select('id,title,body,tag,link,active,pinned,expires_at,created_at')
          .single(),
      )
      if (error) throw error
      return mapAnnouncement(data as UnknownRecord)
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  const created: Announcement = { id: `local-${crypto.randomUUID()}`, title, body, tag: input.tag, link: input.link?.trim() || null, active: input.active, pinned: input.pinned, expiresAt: input.expiresAt || null, createdAt: new Date().toISOString() }
  state.announcements = sortAnnouncements([created, ...state.announcements])
  writeLocal(state)
  return created
}

export async function updateAnnouncement(id: string, patch: Partial<AnnouncementInput>, actorEmail?: string | null): Promise<void> {
  assertAdmin(actorEmail)
  const supabase = getSupabase()
  if (supabase) {
    try {
      const row: Record<string, unknown> = {}
      if (patch.title !== undefined) row.title = patch.title.trim()
      if (patch.body !== undefined) row.body = patch.body.trim()
      if (patch.tag !== undefined) row.tag = patch.tag
      if (patch.link !== undefined) row.link = patch.link?.trim() || null
      if (patch.active !== undefined) row.active = patch.active
      if (patch.pinned !== undefined) row.pinned = patch.pinned
      if (patch.expiresAt !== undefined) row.expires_at = patch.expiresAt || null
      const { error } = await withTimeout(supabase.from('games_announcements').update(row).eq('id', id))
      if (error) throw error
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  state.announcements = sortAnnouncements(
    state.announcements.map((item) =>
      item.id === id
        ? {
            ...item,
            ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
            ...(patch.body !== undefined ? { body: patch.body.trim() } : {}),
            ...(patch.tag !== undefined ? { tag: patch.tag } : {}),
            ...(patch.link !== undefined ? { link: patch.link?.trim() || null } : {}),
            ...(patch.active !== undefined ? { active: patch.active } : {}),
            ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
            ...(patch.expiresAt !== undefined ? { expiresAt: patch.expiresAt || null } : {}),
          }
        : item,
    ),
  )
  writeLocal(state)
}

export async function deleteAnnouncement(id: string, actorEmail?: string | null): Promise<void> {
  assertAdmin(actorEmail)
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { error } = await withTimeout(supabase.from('games_announcements').delete().eq('id', id))
      if (error) throw error
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  state.announcements = state.announcements.filter((item) => item.id !== id)
  writeLocal(state)
}

export async function listPolls(): Promise<Poll[]> {
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('games_polls')
          .select('id,question,status,closes_at,created_at,options:games_poll_options(id,label,genre,notes,added,position)')
          .order('created_at', { ascending: false }),
      )
      if (error) throw error
      return (data ?? []).map((row) => mapPoll(row as UnknownRecord))
    } catch {
      markBackendDown()
      // fall through to the local prototype store
    }
  }
  return [...readLocal().polls].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export async function createPoll(input: PollInput, actorEmail?: string | null): Promise<Poll> {
  assertAdmin(actorEmail)
  const question = input.question.trim()
  const options = input.options.map((option) => ({ ...option, label: option.label.trim(), genre: option.genre.trim(), notes: option.notes.trim() })).filter((option) => option.label)
  if (!question) throw new Error('Add a poll question.')
  if (options.length < 2 || options.length > 6) throw new Error('Add between 2 and 6 game suggestions.')
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data: poll, error: pollError } = await withTimeout(
        supabase.from('games_polls').insert({ question, status: input.status, closes_at: input.closesAt || null }).select('id,question,status,closes_at,created_at').single(),
      )
      if (pollError) throw pollError
      const pollRow = poll as UnknownRecord
      const { data: optionRows, error: optionsError } = await withTimeout(
        supabase
          .from('games_poll_options')
          .insert(options.map((option, index) => ({ poll_id: pollRow.id, label: option.label, genre: option.genre, notes: option.notes, position: index })))
          .select('id,label,genre,notes,added,position'),
      )
      if (optionsError) throw optionsError
      return mapPoll({ ...pollRow, options: optionRows ?? [] })
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  const created: Poll = {
    id: `local-${crypto.randomUUID()}`,
    question,
    status: input.status,
    closesAt: input.closesAt || null,
    createdAt: new Date().toISOString(),
    options: options.map((option) => ({ id: `local-${crypto.randomUUID()}`, label: option.label, genre: option.genre, notes: option.notes, added: false })),
  }
  state.polls = [created, ...state.polls]
  writeLocal(state)
  return created
}

export async function setPollStatus(pollId: string, status: PollStatus, actorEmail?: string | null): Promise<void> {
  assertAdmin(actorEmail)
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { error } = await withTimeout(supabase.from('games_polls').update({ status }).eq('id', pollId))
      if (error) throw error
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  state.polls = state.polls.map((poll) => (poll.id === pollId ? { ...poll, status } : poll))
  writeLocal(state)
}

export async function deletePoll(pollId: string, actorEmail?: string | null): Promise<void> {
  assertAdmin(actorEmail)
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { error } = await withTimeout(supabase.from('games_polls').delete().eq('id', pollId))
      if (error) throw error
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  state.polls = state.polls.filter((poll) => poll.id !== pollId)
  delete state.votes[pollId]
  writeLocal(state)
}

export async function setPollOptionAdded(optionId: string, added: boolean, actorEmail?: string | null): Promise<void> {
  assertAdmin(actorEmail)
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { error } = await withTimeout(supabase.from('games_poll_options').update({ added }).eq('id', optionId))
      if (error) throw error
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  state.polls = state.polls.map((poll) => ({ ...poll, options: poll.options.map((option) => (option.id === optionId ? { ...option, added } : option)) }))
  writeLocal(state)
}

export async function listTallies(polls: Poll[]): Promise<PollTallies> {
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await withTimeout(supabase.from('games_poll_tallies').select('poll_id,option_id,votes'))
      if (error) throw error
      const tallies: PollTallies = {}
      for (const row of (data ?? []) as UnknownRecord[]) {
        const pollId = String(row.poll_id)
        tallies[pollId] = tallies[pollId] ?? {}
        tallies[pollId][String(row.option_id)] = Number(row.votes ?? 0)
      }
      return tallies
    } catch {
      markBackendDown()
      // fall through to the local prototype store
    }
  }
  const state = readLocal()
  const tallies: PollTallies = {}
  for (const poll of polls) {
    const votes = state.votes[poll.id] ?? {}
    const counts: Record<string, number> = {}
    for (const option of poll.options) counts[option.id] = 0
    for (const optionId of Object.values(votes)) counts[optionId] = (counts[optionId] ?? 0) + 1
    tallies[poll.id] = counts
  }
  return tallies
}

export async function getUserVotes(userId: string): Promise<Record<string, string>> {
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await withTimeout(supabase.from('games_poll_votes').select('poll_id,option_id').eq('user_id', userId))
      if (error) throw error
      return Object.fromEntries(((data ?? []) as UnknownRecord[]).map((row) => [String(row.poll_id), String(row.option_id)]))
    } catch {
      markBackendDown()
      // fall through to the local prototype store
    }
  }
  const state = readLocal()
  const result: Record<string, string> = {}
  for (const [pollId, votes] of Object.entries(state.votes)) {
    if (votes[userId]) result[pollId] = votes[userId]
  }
  return result
}

export async function castPollVote(pollId: string, optionId: string, userId: string): Promise<void> {
  if (!userId) throw new Error('Sign in to vote.')
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { error } = await withTimeout(
        supabase.from('games_poll_votes').upsert({ poll_id: pollId, option_id: optionId, user_id: userId }, { onConflict: 'poll_id,user_id' }),
      )
      if (error) throw error
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  const poll = state.polls.find((item) => item.id === pollId)
  if (!poll) throw new Error('That poll no longer exists.')
  if (!isPollOpen(poll)) throw new Error('This poll is closed.')
  if (!poll.options.some((option) => option.id === optionId)) throw new Error('Choose a valid option.')
  state.votes[pollId] = { ...(state.votes[pollId] ?? {}), [userId]: optionId }
  writeLocal(state)
}

function readFavoritesMap(): Record<string, string[]> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? '{}') as Record<string, string[]>
  } catch {
    return {}
  }
}

function writeFavoritesMap(map: Record<string, string[]>) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(map))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export async function getUserFavorites(userId: string): Promise<string[]> {
  const supabase = getSupabase()
  if (supabase) {
    try {
      const { data, error } = await withTimeout(supabase.from('games_favorites').select('game_slug').eq('user_id', userId))
      if (error) throw error
      return ((data ?? []) as UnknownRecord[]).map((row) => String(row.game_slug))
    } catch {
      markBackendDown()
      // fall through to the local prototype store
    }
  }
  const state = readLocal()
  const fromState = state.favorites[userId] ?? []
  const fromKey = readFavoritesMap()[userId] ?? []
  return Array.from(new Set([...fromState, ...fromKey]))
}

export async function toggleFavorite(userId: string, slug: string, currentlyFavorite: boolean): Promise<void> {
  if (!userId) throw new Error('Sign in to save favourites.')
  const supabase = getSupabase()
  if (supabase) {
    try {
      if (currentlyFavorite) {
        const { error } = await withTimeout(supabase.from('games_favorites').delete().eq('user_id', userId).eq('game_slug', slug))
        if (error) throw error
      } else {
        const { error } = await withTimeout(supabase.from('games_favorites').insert({ user_id: userId, game_slug: slug }))
        if (error) throw error
      }
      return
    } catch (error) {
      if (isPermissionError(error)) throw error
      markBackendDown()
    }
  }
  const state = readLocal()
  const current = new Set(state.favorites[userId] ?? [])
  if (currentlyFavorite) current.delete(slug)
  else current.add(slug)
  state.favorites[userId] = [...current]
  writeLocal(state)
  const map = readFavoritesMap()
  map[userId] = [...current]
  writeFavoritesMap(map)
}

export function getRecentlyPlayed(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]') as unknown
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : []
  } catch {
    return []
  }
}

export function addRecentlyPlayed(slug: string) {
  if (typeof window === 'undefined') return
  const next = [slug, ...getRecentlyPlayed().filter((item) => item !== slug)].slice(0, 8)
  window.localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export const STORE_CHANGE_EVENT = CHANGE_EVENT
export const LOCAL_STORE_KEYS = { LOCAL_KEY, FAVORITES_KEY, RECENT_KEY }
export const isLocalFallback = isLocalOnly
