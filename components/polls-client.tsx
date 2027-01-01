'use client'

import Link from 'next/link'
import { ArrowLeft, Archive, Trophy } from 'lucide-react'
import { useGamesData } from '@/components/providers'
import { PollCard } from '@/components/poll-card'
import { Skeleton } from '@/components/ui/skeleton'
import { isPollOpen } from '@/lib/store'

export function PollsClient() {
  const { polls, loading } = useGamesData()
  const activePolls = polls.filter((poll) => isPollOpen(poll))
  const closedPolls = polls.filter((poll) => !isPollOpen(poll))

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-white">
        <ArrowLeft size={15} /> Back to games
      </Link>
      <p className="eyebrow mt-6">Community polls</p>
      <h1 className="mt-2 text-4xl font-bold tracking-[-.035em] text-foreground sm:text-5xl">Polls &amp; results</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
        Every poll shapes the arcade. Open polls accept one vote per account (change it any time); closed polls keep their final results here.
      </p>

      {loading ? (
        <div className="mt-10 flex flex-col gap-4">
          <Skeleton className="h-56 w-full rounded-2xl bg-[#1b2537]" />
          <Skeleton className="h-56 w-full rounded-2xl bg-[#1b2537]" />
        </div>
      ) : (
        <div className="mt-10 flex flex-col gap-12">
          <section aria-labelledby="open-polls-title">
            <h2 id="open-polls-title" className="flex items-center gap-2 text-xl font-bold text-foreground">
              <Trophy size={18} className="text-cyan-300" /> Open polls
            </h2>
            {activePolls.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-10 text-center">
                <p className="text-sm font-semibold text-foreground">No open polls right now</p>
                <p className="mt-1 text-sm text-muted-foreground">Check back soon — the next vote is on its way.</p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4">
                {activePolls.map((poll) => (
                  <PollCard key={poll.id} poll={poll} />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="closed-polls-title">
            <h2 id="closed-polls-title" className="flex items-center gap-2 text-xl font-bold text-foreground">
              <Archive size={18} className="text-cyan-300" /> Archive
            </h2>
            {closedPolls.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-10 text-center">
                <p className="text-sm font-semibold text-foreground">No closed polls yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Results will appear here once a poll ends.</p>
              </div>
            ) : (
              <div className="mt-4 grid gap-4">
                {closedPolls.map((poll) => (
                  <PollCard key={poll.id} poll={poll} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
