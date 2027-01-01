'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Megaphone, X } from 'lucide-react'
import { announcementIsLive, type Announcement, type AnnouncementTag } from '@/lib/store'

const DISMISS_KEY = 'lornet-games:dismissed-announcements'

export const announcementTagStyles: Record<AnnouncementTag, string> = {
  Info: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
  Update: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-200',
  Event: 'border-amber-300/30 bg-amber-300/10 text-amber-200',
}

export function formatAnnouncementDate(value: string) {
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
  } catch {
    return ''
  }
}

function readDismissed(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(DISMISS_KEY) ?? '[]') as unknown
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function AnnouncementBanner({ announcements }: { announcements: Announcement[] }) {
  const [dismissed, setDismissed] = useState<string[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setDismissed(readDismissed())
    setReady(true)
  }, [])

  const liveAnnouncements = useMemo(
    () => announcements.filter((item) => announcementIsLive(item) && !dismissed.includes(item.id)),
    [announcements, dismissed],
  )
  const top = liveAnnouncements[0]

  function dismiss(id: string) {
    const next = Array.from(new Set([...readDismissed(), id]))
    setDismissed(next)
    try {
      window.localStorage.setItem(DISMISS_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors (private mode etc.)
    }
  }

  if (!ready || !top) return null

  return (
    <section aria-label="Latest announcement" className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="panel relative flex flex-col gap-3 overflow-hidden rounded-2xl border-cyan-400/20 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-cyan-400/10 blur-3xl" aria-hidden="true" />
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
          <Megaphone size={18} />
        </span>
        <div className="relative min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[.12em] ${announcementTagStyles[top.tag]}`}>
              {top.tag}
            </span>
            <h2 className="text-sm font-semibold text-foreground">{top.title}</h2>
            <span className="font-mono text-[10px] text-muted-foreground">{formatAnnouncementDate(top.createdAt)}</span>
          </div>
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{top.body}</p>
          {liveAnnouncements.length > 1 && (
            <p className="mt-1 text-xs text-cyan-300/80">+{liveAnnouncements.length - 1} more active notice{liveAnnouncements.length - 1 === 1 ? '' : 's'} below.</p>
          )}
        </div>
        <div className="relative flex shrink-0 items-center gap-2 self-start sm:self-center">
          {top.link && (
            <a
              href={top.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-300 px-3 text-xs font-semibold text-[#041318] transition hover:bg-cyan-200"
            >
              Open link <ArrowUpRight size={14} />
            </a>
          )}
          <a href="#announcements" className="inline-flex h-9 items-center rounded-lg px-2.5 text-xs font-medium text-cyan-200/90 transition hover:bg-white/5 hover:text-cyan-100">
            All updates
          </a>
          <button
            type="button"
            onClick={() => dismiss(top.id)}
            aria-label={`Dismiss announcement: ${top.title}`}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-white/5 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </section>
  )
}
