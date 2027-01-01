'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth, useGamesData } from '@/components/providers'
import { isPollOpen, type Poll } from '@/lib/store'

function formatCloseDate(value: string) {
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
  } catch {
    return ''
  }
}

export function PollCard({ poll }: { poll: Poll }) {
  const router = useRouter()
  const { user } = useAuth()
  const { votes, tallies, castVote } = useGamesData()
  const counts = tallies[poll.id] ?? {}
  const total = poll.options.reduce((sum, option) => sum + (counts[option.id] ?? 0), 0)
  const myVote = votes[poll.id]
  const open = isPollOpen(poll)

  async function handleVote(optionId: string) {
    if (!open) return
    if (!user) {
      toast.error('Sign in to vote in community polls.', {
        action: { label: 'Log in', onClick: () => router.push('/login') },
      })
      return
    }
    if (myVote === optionId) {
      toast.info('That is already your pick.')
      return
    }
    try {
      await castVote(poll.id, optionId)
      toast.success(myVote ? 'Your vote was updated.' : 'Vote recorded. Thanks for voting!')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not record your vote.')
    }
  }

  return (
    <article className="panel rounded-2xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="eyebrow inline-flex items-center gap-1.5">
          <Trophy size={13} /> Vote for next game
        </span>
        {open ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-400" /> Open
          </span>
        ) : (
          <span className="rounded-full border border-[#263244] bg-white/5 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">Closed</span>
        )}
      </div>

      <h3 className="mt-3 text-2xl font-bold tracking-[-.025em] text-foreground">{poll.question}</h3>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
        {open
          ? poll.closesAt
            ? `Voting closes ${formatCloseDate(poll.closesAt)}. Pick your favorite idea — you can change your vote any time.`
            : 'Pick your favorite idea. You can switch your vote any time while the poll is open.'
          : 'Voting has closed. These are the final results.'}
      </p>

      <div className="mt-5 flex flex-col gap-2.5" role="group" aria-label={`Vote in: ${poll.question}`}>
        {poll.options.map((option) => {
          const count = counts[option.id] ?? 0
          const percent = total > 0 ? Math.round((count / total) * 100) : 0
          const selected = myVote === option.id
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => void handleVote(option.id)}
              disabled={!open}
              aria-pressed={selected}
              className={`relative w-full overflow-hidden rounded-xl border px-4 py-3 text-left transition-colors ${
                selected
                  ? 'border-cyan-400/60 bg-cyan-400/10'
                  : 'border-[#1f2937] bg-[#0b1220] hover:border-cyan-400/35 hover:bg-[#0e1829]'
              } ${open ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <span
                className="absolute inset-y-0 left-0 bg-cyan-400/10 transition-[width] duration-500"
                style={{ width: `${percent}%` }}
                aria-hidden="true"
              />
              <span className="relative flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{option.label}</span>
                    {option.genre && (
                      <span className="rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                        {option.genre}
                      </span>
                    )}
                    {option.added && (
                      <span className="rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        Added
                      </span>
                    )}
                    {selected && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-200">
                        <Check size={12} /> Your vote
                      </span>
                    )}
                  </span>
                  {option.notes && <span className="mt-1 block text-xs leading-5 text-muted-foreground">{option.notes}</span>}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-bold tabular-nums text-foreground">{percent}%</span>
                  <span className="block text-[11px] tabular-nums text-muted-foreground">
                    {count} {count === 1 ? 'vote' : 'votes'}
                  </span>
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {total.toLocaleString()} total {total === 1 ? 'vote' : 'votes'}
          {open && myVote ? ' · Click another option to switch your vote.' : ''}
        </span>
        {!user && (
          <span>
            <Link href="/login" className="font-semibold text-cyan-300 hover:text-cyan-200">
              Log in
            </Link>{' '}
            to vote.
          </span>
        )}
      </div>
    </article>
  )
}
