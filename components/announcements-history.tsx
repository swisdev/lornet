'use client'

import { ArrowUpRight, Megaphone } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { announcementTagStyles, formatAnnouncementDate } from '@/components/announcement-banner'
import { announcementIsLive, type Announcement } from '@/lib/store'

export function AnnouncementsHistory({ announcements, loading }: { announcements: Announcement[]; loading: boolean }) {
  return (
    <section id="announcements" aria-labelledby="announcements-title" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Announcements</p>
          <h2 id="announcements-title" className="mt-2 text-3xl font-bold tracking-[-.03em] text-foreground sm:text-4xl">
            Updates from the arcade
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Announcements and patch notes from the Lornet Games team. Newest notices appear first.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-[#1f2937] bg-[#111827] p-5">
              <Skeleton className="h-5 w-24 rounded-md bg-[#1f2937]" />
              <Skeleton className="mt-3 h-4 w-2/3 rounded-md bg-[#1f2937]" />
              <Skeleton className="mt-2 h-4 w-full rounded-md bg-[#1f2937]" />
            </div>
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl border border-[#1f2937] bg-[#111827] text-cyan-300">
            <Megaphone size={18} />
          </span>
          <p className="mt-4 text-sm font-semibold text-foreground">No announcements yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Check back soon for new game drops and updates.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {announcements.map((item) => (
            <article key={item.id} className="flex flex-col rounded-2xl border border-[#1f2937] bg-[#111827] p-5 transition-colors hover:border-[#2c3a4f]">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[.12em] ${announcementTagStyles[item.tag]}`}>
                  {item.tag}
                </span>
                {item.pinned && <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">Pinned</span>}
                {announcementIsLive(item) ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300">
                    <span className="size-1.5 rounded-full bg-emerald-400" /> Active
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground/80">Archived</span>
                )}
                <span className="ml-auto font-mono text-[10px] text-muted-foreground">{formatAnnouncementDate(item.createdAt)}</span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
              {item.link && (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200"
                >
                  Learn more <ArrowUpRight size={15} />
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
