'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Trophy,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth, useGamesData } from '@/components/providers'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  createAnnouncement,
  createPoll,
  deleteAnnouncement,
  deletePoll,
  isPollOpen,
  setPollOptionAdded,
  setPollStatus,
  updateAnnouncement,
  type Announcement,
  type AnnouncementInput,
  type AnnouncementTag,
  type Poll,
  type PollInput,
  type PollOptionInput,
} from '@/lib/store'

type AnnouncementForm = {
  id: string | null
  title: string
  body: string
  tag: AnnouncementTag
  link: string
  active: boolean
  pinned: boolean
  expiresAt: string
}

type PollForm = {
  question: string
  status: 'active' | 'closed'
  closesAt: string
  options: PollOptionInput[]
}

const emptyAnnouncement: AnnouncementForm = { id: null, title: '', body: '', tag: 'Update', link: '', active: true, pinned: false, expiresAt: '' }
const emptyPoll: PollForm = {
  question: '',
  status: 'active',
  closesAt: '',
  options: [
    { label: '', genre: '', notes: '' },
    { label: '', genre: '', notes: '' },
  ],
}

function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16)
}

function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null
}

function formatDateTime(iso: string | null) {
  if (!iso) return 'No expiry'
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
  } catch {
    return ''
  }
}

function TagPill({ tag }: { tag: AnnouncementTag }) {
  const styles: Record<AnnouncementTag, string> = {
    Info: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
    Update: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200',
    Event: 'border-amber-300/30 bg-amber-300/10 text-amber-200',
  }
  return <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[.12em] ${styles[tag]}`}>{tag}</span>
}

function ToggleChip({ active, onToggle, children, label }: { active: boolean; onToggle: () => void; children: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onToggle}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
        active ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-200' : 'border-[#263244] bg-[#0b1220] text-muted-foreground hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}

function AnnouncementManager({ adminEmail }: { adminEmail: string }) {
  const { announcements, loading, refresh } = useGamesData()
  const [form, setForm] = useState<AnnouncementForm>(emptyAnnouncement)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  function openCreate() {
    setForm(emptyAnnouncement)
    setDialogOpen(true)
  }
  function openEdit(item: Announcement) {
    setForm({
      id: item.id,
      title: item.title,
      body: item.body,
      tag: item.tag,
      link: item.link ?? '',
      active: item.active,
      pinned: item.pinned,
      expiresAt: toLocalInput(item.expiresAt),
    })
    setDialogOpen(true)
  }

  async function runAction(action: () => Promise<void>, success: string) {
    try {
      await action()
      await refresh()
      toast.success(success)
      return true
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'That action could not be completed.')
      return false
    }
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.title.trim() || !form.body.trim()) {
      toast.error('Add a title and a message.')
      return
    }
    setBusy(true)
    const payload: AnnouncementInput = {
      title: form.title,
      body: form.body,
      tag: form.tag,
      link: form.link.trim() || null,
      active: form.active,
      pinned: form.pinned,
      expiresAt: fromLocalInput(form.expiresAt),
    }
    const ok = await runAction(
      () => (form.id ? updateAnnouncement(form.id, payload, adminEmail) : createAnnouncement(payload, adminEmail).then(() => undefined)),
      form.id ? 'Announcement updated.' : 'Announcement published.',
    )
    setBusy(false)
    if (ok) setDialogOpen(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">Announcements</h2>
          <p className="mt-1 text-sm text-muted-foreground">Publish updates to the home banner and the announcements history.</p>
        </div>
        <Button type="button" className="h-10 rounded-xl px-4" onClick={openCreate}>
          <Plus data-icon="inline-start" /> New announcement
        </Button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl bg-[#1b2537]" />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-12 text-center">
          <Megaphone className="mx-auto text-cyan-300" size={22} />
          <p className="mt-3 text-sm font-semibold text-foreground">No announcements yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Create your first notice to show it on the home page.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {announcements.map((item) => (
            <article key={item.id} className="rounded-2xl border border-[#1f2937] bg-[#111827] p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <TagPill tag={item.tag} />
                {item.pinned && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <Pin size={11} /> Pinned
                  </span>
                )}
                <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium ${item.active ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/5 text-muted-foreground'}`}>
                  {item.active ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                  {item.active ? 'Active' : 'Inactive'}
                </span>
                <span className="ml-auto font-mono text-[10px] text-muted-foreground">{formatDateTime(item.createdAt)}</span>
              </div>
              <h3 className="mt-2.5 text-lg font-bold text-foreground">{item.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#1f2937] pt-3 text-xs text-muted-foreground">
                <Calendar size={13} /> Expires: {formatDateTime(item.expiresAt)}
                <span className="ml-auto flex flex-wrap gap-1.5">
                  <Button type="button" variant="outline" size="sm" className="h-9 rounded-lg text-xs" onClick={() => openEdit(item)}>
                    <Pencil data-icon="inline-start" /> Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg text-xs"
                    onClick={() => void runAction(() => updateAnnouncement(item.id, { active: !item.active }, adminEmail), item.active ? 'Announcement hidden.' : 'Announcement activated.')}
                  >
                    {item.active ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg text-xs"
                    onClick={() => void runAction(() => updateAnnouncement(item.id, { pinned: !item.pinned }, adminEmail), item.pinned ? 'Announcement unpinned.' : 'Announcement pinned.')}
                  >
                    <Pin data-icon="inline-start" /> {item.pinned ? 'Unpin' : 'Pin'}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="h-9 rounded-lg text-xs"
                    onClick={() => {
                      if (!window.confirm(`Delete “${item.title}”? This cannot be undone.`)) return
                      void runAction(() => deleteAnnouncement(item.id, adminEmail), 'Announcement deleted.')
                    }}
                  >
                    <Trash2 data-icon="inline-start" /> Delete
                  </Button>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{form.id ? 'Edit announcement' : 'New announcement'}</DialogTitle>
            <DialogDescription>{form.id ? 'Update this notice for every visitor.' : 'Publish a notice to the home page right away.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForm} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              Title
              <input className="field-input" value={form.title} maxLength={120} required onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="New games just landed" />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              Message
              <textarea
                className="field-input min-h-[96px] resize-y py-2.5"
                value={form.body}
                maxLength={600}
                required
                onChange={(event) => setForm({ ...form, body: event.target.value })}
                placeholder="Tell players what is new."
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
                Tag
                <select className="field-input" value={form.tag} onChange={(event) => setForm({ ...form, tag: event.target.value as AnnouncementTag })}>
                  <option value="Info">Info</option>
                  <option value="Update">Update</option>
                  <option value="Event">Event</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
                Optional link
                <input type="url" className="field-input" value={form.link} onChange={(event) => setForm({ ...form, link: event.target.value })} placeholder="https://…" />
              </label>
            </div>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              Expires (optional)
              <input type="datetime-local" className="field-input" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} />
            </label>
            <div className="flex flex-wrap gap-2">
              <ToggleChip active={form.active} onToggle={() => setForm({ ...form, active: !form.active })} label="Toggle active">
                {form.active ? <CheckCircle2 size={14} /> : <Circle size={14} />} Active
              </ToggleChip>
              <ToggleChip active={form.pinned} onToggle={() => setForm({ ...form, pinned: !form.pinned })} label="Toggle pinned">
                <Pin size={14} /> Pinned
              </ToggleChip>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="h-10 rounded-xl px-4" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy} className="h-10 rounded-xl px-4">
                {busy ? 'Saving…' : form.id ? 'Save changes' : 'Publish announcement'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PollManager({ adminEmail }: { adminEmail: string }) {
  const { polls, tallies, loading, refresh } = useGamesData()
  const [form, setForm] = useState<PollForm>(emptyPoll)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  function updateOption(index: number, patch: Partial<PollOptionInput>) {
    setForm((current) => ({ ...current, options: current.options.map((option, i) => (i === index ? { ...option, ...patch } : option)) }))
  }

  async function runAction(action: () => Promise<void>, success: string) {
    try {
      await action()
      await refresh()
      toast.success(success)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'That action could not be completed.')
    }
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleaned = form.options.map((option) => ({ label: option.label.trim(), genre: option.genre.trim(), notes: option.notes.trim() })).filter((option) => option.label)
    if (!form.question.trim()) return toast.error('Add a poll question.')
    if (cleaned.length < 2 || cleaned.length > 6) return toast.error('Add between 2 and 6 game suggestions.')
    setBusy(true)
    const payload: PollInput = { question: form.question, status: form.status, closesAt: fromLocalInput(form.closesAt), options: cleaned }
    try {
      await createPoll(payload, adminEmail)
      await refresh()
      toast.success('Poll created.')
      setForm(emptyPoll)
      setDialogOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the poll.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">Game request polls</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ask the community what to build next, then mark the winner as added.</p>
        </div>
        <Button type="button" className="h-10 rounded-xl px-4" onClick={() => { setForm(emptyPoll); setDialogOpen(true) }}>
          <Plus data-icon="inline-start" /> New poll
        </Button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} className="h-40 w-full rounded-2xl bg-[#1b2537]" />
          ))}
        </div>
      ) : polls.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-12 text-center">
          <Trophy className="mx-auto text-cyan-300" size={22} />
          <p className="mt-3 text-sm font-semibold text-foreground">No polls yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Create a poll to let players vote on the next game.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {polls.map((poll) => {
            const counts = tallies[poll.id] ?? {}
            const total = poll.options.reduce((sum, option) => sum + (counts[option.id] ?? 0), 0)
            const open = isPollOpen(poll)
            return (
              <article key={poll.id} className="rounded-2xl border border-[#1f2937] bg-[#111827] p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <TagPill tag="Event" />
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${open ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/5 text-muted-foreground'}`}>
                    {open ? 'Open' : 'Closed'}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {total} total votes · closes {formatDateTime(poll.closesAt)}
                  </span>
                </div>
                <h3 className="mt-2.5 text-lg font-bold text-foreground">{poll.question}</h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {poll.options.map((option) => {
                    const count = counts[option.id] ?? 0
                    const percent = total > 0 ? Math.round((count / total) * 100) : 0
                    return (
                      <li key={option.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1f2937] bg-[#0b1220] px-3 py-2.5">
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                            {option.label}
                            {option.added && (
                              <span className="rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">Added</span>
                            )}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {count} {count === 1 ? 'vote' : 'votes'} · {percent}%{option.genre ? ` · ${option.genre}` : ''}
                          </span>
                        </span>
                        <Button
                          type="button"
                          variant={option.added ? 'secondary' : 'outline'}
                          size="sm"
                          className="h-9 rounded-lg text-xs"
                          onClick={() => void runAction(() => setPollOptionAdded(option.id, !option.added, adminEmail), option.added ? 'Marked as not added.' : `Marked “${option.label}” as added.`)}
                        >
                          {option.added ? 'Unmark added' : 'Mark as added'}
                        </Button>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#1f2937] pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg text-xs"
                    onClick={() => void runAction(() => setPollStatus(poll.id, open ? 'closed' : 'active', adminEmail), open ? 'Poll closed.' : 'Poll reopened.')}
                  >
                    <RefreshCw data-icon="inline-start" /> {open ? 'Close poll' : 'Reopen poll'}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="ml-auto h-9 rounded-lg text-xs"
                    onClick={() => {
                      if (!window.confirm(`Delete the poll “${poll.question}”? All votes will be removed.`)) return
                      void runAction(() => deletePoll(poll.id, adminEmail), 'Poll deleted.')
                    }}
                  >
                    <Trash2 data-icon="inline-start" /> Delete poll
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Create a poll</DialogTitle>
            <DialogDescription>Offer 2–6 game ideas for the community to vote on.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForm} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
              Question
              <input className="field-input" required maxLength={140} value={form.question} onChange={(event) => setForm({ ...form, question: event.target.value })} placeholder="Which game should we add next?" />
            </label>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Game suggestions ({form.options.length}/6)</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-lg text-xs"
                  disabled={form.options.length >= 6}
                  onClick={() => setForm({ ...form, options: [...form.options, { label: '', genre: '', notes: '' }] })}
                >
                  <Plus data-icon="inline-start" /> Add option
                </Button>
              </div>
              {form.options.map((option, index) => (
                <div key={index} className="grid gap-2 rounded-xl border border-[#1f2937] bg-[#0b1220] p-3 sm:grid-cols-[1.1fr_.7fr_1.2fr_auto]">
                  <input className="field-input h-10" aria-label={`Option ${index + 1} name`} value={option.label} maxLength={60} placeholder="Game name" onChange={(event) => updateOption(index, { label: event.target.value })} required />
                  <input className="field-input h-10" aria-label={`Option ${index + 1} genre`} value={option.genre} maxLength={30} placeholder="Genre" onChange={(event) => updateOption(index, { genre: event.target.value })} />
                  <input className="field-input h-10" aria-label={`Option ${index + 1} notes`} value={option.notes} maxLength={120} placeholder="Short note" onChange={(event) => updateOption(index, { notes: event.target.value })} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove option ${index + 1}`}
                    disabled={form.options.length <= 2}
                    onClick={() => setForm({ ...form, options: form.options.filter((_, i) => i !== index) })}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
                Status
                <select className="field-input" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as 'active' | 'closed' })}>
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-300">
                Closes (optional)
                <input type="datetime-local" className="field-input" value={form.closesAt} onChange={(event) => setForm({ ...form, closesAt: event.target.value })} />
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="h-10 rounded-xl px-4" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy} className="h-10 rounded-xl px-4">{busy ? 'Creating…' : 'Create poll'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function AdminDashboard({ adminEmail }: { adminEmail: string }) {
  const { loading: authLoading, isAdmin } = useAuth()

  if (authLoading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-48 rounded-lg bg-[#1b2537]" />
        <Skeleton className="mt-4 h-64 w-full rounded-2xl bg-[#1b2537]" />
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-200">
          <ShieldAlert size={24} />
        </span>
        <p className="eyebrow mt-6 text-rose-300">403 — Unauthorized</p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-.03em] text-foreground">Admins only</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">This account does not have permission to manage announcements or polls.</p>
        <Link href="/" className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl border border-[#263244] px-4 text-sm text-white">
          <ArrowLeft size={15} /> Back to games
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow inline-flex items-center gap-1.5"><ShieldAlert size={13} /> Admin</p>
          <h1 className="mt-2 text-4xl font-bold tracking-[-.035em] text-foreground">Control room</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Signed in as <span className="font-mono text-xs text-cyan-200">{adminEmail}</span></p>
        </div>
        <Link href="/" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#263244] bg-[#111827] px-4 text-sm text-muted-foreground transition hover:text-white">
          <ArrowLeft size={15} /> Back to games
        </Link>
      </div>

      <Tabs defaultValue="announcements">
        <TabsList className="mb-6 h-11 rounded-xl border border-[#1f2937] bg-[#111827] p-1">
          <TabsTrigger value="announcements" className="h-9 rounded-lg px-4 text-sm data-active:bg-cyan-400/10 data-active:text-cyan-200 dark:data-active:bg-cyan-400/10 dark:data-active:text-cyan-200">
            <Megaphone data-icon="inline-start" /> Announcements
          </TabsTrigger>
          <TabsTrigger value="polls" className="h-9 rounded-lg px-4 text-sm data-active:bg-cyan-400/10 data-active:text-cyan-200 dark:data-active:bg-cyan-400/10 dark:data-active:text-cyan-200">
            <Trophy data-icon="inline-start" /> Polls
          </TabsTrigger>
        </TabsList>
        <TabsContent value="announcements">
          <AnnouncementManager adminEmail={adminEmail} />
        </TabsContent>
        <TabsContent value="polls">
          <PollManager adminEmail={adminEmail} />
        </TabsContent>
      </Tabs>
    </main>
  )
}
