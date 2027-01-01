'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { getRole, isAdminEmail, type UserRole } from '@/lib/auth'
import {
  addRecentlyPlayed,
  castPollVote,
  getRecentlyPlayed,
  getUserFavorites,
  getUserVotes,
  listAnnouncements,
  listPolls,
  listTallies,
  STORE_CHANGE_EVENT,
  toggleFavorite as toggleFavoriteInStore,
  type Announcement,
  type Poll,
  type PollTallies,
} from '@/lib/store'

type AuthContextValue = {
  user: User | null
  loading: boolean
  unavailable: boolean
  isAdmin: boolean
  role: UserRole
  signOut: () => Promise<void>
}

type DataContextValue = {
  announcements: Announcement[]
  polls: Poll[]
  tallies: PollTallies
  loading: boolean
  personalLoading: boolean
  votes: Record<string, string>
  favorites: string[]
  recentlyPlayed: string[]
  refresh: () => Promise<void>
  toggleFavorite: (slug: string) => Promise<void>
  castVote: (pollId: string, optionId: string) => Promise<void>
  recordPlayed: (slug: string) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const DataContext = createContext<DataContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <Providers>')
  return context
}

export function useGamesData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useGamesData must be used inside <Providers>')
  return context
}

export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authUnavailable, setAuthUnavailable] = useState(false)

  useEffect(() => {
    let active = true
    let supabase: ReturnType<typeof createClient> | null = null
    try {
      supabase = createClient()
    } catch {
      setAuthUnavailable(true)
      setAuthLoading(false)
      return
    }

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return
        setUser(data.user ?? null)
        setAuthLoading(false)
      })
      .catch(() => {
        if (!active) return
        setAuthUnavailable(true)
        setAuthLoading(false)
      })
    const timeout = setTimeout(() => {
      if (!active) return
      setAuthUnavailable(true)
      setAuthLoading(false)
    }, 1600)

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })

    return () => {
      active = false
      clearTimeout(timeout)
      listener.subscription.unsubscribe()
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      const supabase = createClient()
      await Promise.race([supabase.auth.signOut(), new Promise((resolve) => setTimeout(resolve, 1200))])
    } catch {
      // Clear the local session state even if the auth service is unreachable.
    }
    setUser(null)
  }, [])

  const authValue = useMemo<AuthContextValue>(
    () => ({
      user,
      loading: authLoading,
      unavailable: authUnavailable,
      isAdmin: isAdminEmail(user?.email),
      role: getRole(user?.email),
      signOut,
    }),
    [authLoading, authUnavailable, signOut, user],
  )

  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [polls, setPolls] = useState<Poll[]>([])
  const [tallies, setTallies] = useState<PollTallies>({})
  const [dataLoading, setDataLoading] = useState(true)
  const [votes, setVotes] = useState<Record<string, string>>({})
  const [favorites, setFavorites] = useState<string[]>([])
  const [personalLoading, setPersonalLoading] = useState(false)
  const [recentlyPlayed, setRecentlyPlayed] = useState<string[]>([])

  const reloadContent = useCallback(async () => {
    const [nextAnnouncements, nextPolls] = await Promise.all([listAnnouncements(), listPolls()])
    const nextTallies = await listTallies(nextPolls)
    setAnnouncements(nextAnnouncements)
    setPolls(nextPolls)
    setTallies(nextTallies)
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await reloadContent()
      } finally {
        if (active) setDataLoading(false)
      }
    })()
    setRecentlyPlayed(getRecentlyPlayed())
    return () => {
      active = false
    }
  }, [reloadContent])

  useEffect(() => {
    if (!user) {
      setVotes({})
      setFavorites([])
      setPersonalLoading(false)
      return
    }
    let active = true
    setPersonalLoading(true)
    ;(async () => {
      try {
        const [nextVotes, nextFavorites] = await Promise.all([getUserVotes(user.id), getUserFavorites(user.id)])
        if (!active) return
        setVotes(nextVotes)
        setFavorites(nextFavorites)
      } finally {
        if (active) setPersonalLoading(false)
      }
    })().catch(() => undefined)
    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    const handleChange = () => {
      void reloadContent()
      setRecentlyPlayed(getRecentlyPlayed())
      if (user) void getUserFavorites(user.id).then(setFavorites).catch(() => undefined)
    }
    window.addEventListener(STORE_CHANGE_EVENT, handleChange)
    window.addEventListener('storage', handleChange)
    return () => {
      window.removeEventListener(STORE_CHANGE_EVENT, handleChange)
      window.removeEventListener('storage', handleChange)
    }
  }, [reloadContent, user])

  const refresh = useCallback(async () => {
    await reloadContent()
    if (user) {
      const [nextVotes, nextFavorites] = await Promise.all([getUserVotes(user.id), getUserFavorites(user.id)])
      setVotes(nextVotes)
      setFavorites(nextFavorites)
    }
  }, [reloadContent, user])

  const toggleFavorite = useCallback(
    async (slug: string) => {
      if (!user) throw new Error('AUTH_REQUIRED')
      const currentlyFavorite = favorites.includes(slug)
      await toggleFavoriteInStore(user.id, slug, currentlyFavorite)
      setFavorites((previous) => (currentlyFavorite ? previous.filter((item) => item !== slug) : [...previous, slug]))
    },
    [favorites, user],
  )

  const castVote = useCallback(
    async (pollId: string, optionId: string) => {
      if (!user) throw new Error('AUTH_REQUIRED')
      await castPollVote(pollId, optionId, user.id)
      setVotes((previous) => ({ ...previous, [pollId]: optionId }))
      const nextTallies = await listTallies(polls)
      setTallies(nextTallies)
    },
    [polls, user],
  )

  const recordPlayed = useCallback((slug: string) => {
    addRecentlyPlayed(slug)
    setRecentlyPlayed(getRecentlyPlayed())
  }, [])

  const dataValue = useMemo<DataContextValue>(
    () => ({
      announcements,
      polls,
      tallies,
      loading: dataLoading,
      personalLoading,
      votes,
      favorites,
      recentlyPlayed,
      refresh,
      toggleFavorite,
      castVote,
      recordPlayed,
    }),
    [announcements, castVote, dataLoading, favorites, personalLoading, polls, recordPlayed, recentlyPlayed, refresh, tallies, toggleFavorite, votes],
  )

  return (
    <AuthContext.Provider value={authValue}>
      <DataContext.Provider value={dataValue}>{children}</DataContext.Provider>
    </AuthContext.Provider>
  )
}
