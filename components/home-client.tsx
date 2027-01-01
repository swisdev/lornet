'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Dices, Heart, SearchX, Sparkles, Trophy, X } from 'lucide-react'
import { GAME_CATEGORIES, games, getGameBySlug, type Game, type GameCategory } from '@/lib/games'
import { useAuth, useGamesData } from '@/components/providers'
import { AnnouncementBanner } from '@/components/announcement-banner'
import { AnnouncementsHistory } from '@/components/announcements-history'
import { GameCard } from '@/components/game-card'
import { PollCard } from '@/components/poll-card'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { isPollOpen } from '@/lib/store'

const featuredGames = games.filter((game) => game.featured)

function GameCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#1f2937] bg-[#111827]">
      <Skeleton className="aspect-[16/10] w-full rounded-none bg-[#1b2537]" />
      <div className="p-4">
        <Skeleton className="h-5 w-2/3 rounded-md bg-[#1b2537]" />
        <Skeleton className="mt-2 h-4 w-full rounded-md bg-[#1b2537]" />
      </div>
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Loading games">
      {Array.from({ length: 8 }).map((_, index) => (
        <GameCardSkeleton key={index} />
      ))}
    </div>
  )
}

function ScrollStrip({ title, subtitle, items, emptyHint }: { title: string; subtitle?: string; items: Game[]; emptyHint?: string }) {
  if (items.length === 0) return null
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8" aria-label={title}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-[-.02em] text-foreground sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {items.map((game) => (
          <div key={game.slug} className="w-[260px] shrink-0 snap-start sm:w-[300px]">
            <GameCard game={game} />
          </div>
        ))}
      </div>
      {emptyHint && <p className="mt-2 text-xs text-muted-foreground">{emptyHint}</p>}
    </section>
  )
}

export function HomeClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const { announcements, polls, loading: dataLoading, favorites, recentlyPlayed, personalLoading } = useGamesData()
  const [category, setCategory] = useState<(typeof GAME_CATEGORIES)[number]>('All')

  const query = (searchParams.get('q') ?? '').trim()
  const favoritesView = searchParams.get('view') === 'favorites'
  const needle = query.toLowerCase()

  const activePolls = useMemo(() => polls.filter((poll) => isPollOpen(poll)), [polls])

  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      if (category !== 'All' && game.category !== category) return false
      if (favoritesView && !favorites.includes(game.slug)) return false
      if (!needle) return true
      return `${game.title} ${game.category} ${game.description}`.toLowerCase().includes(needle)
    })
  }, [category, favorites, favoritesView, needle])

  const recentGames = recentlyPlayed.map((slug) => getGameBySlug(slug)).filter((game): game is Game => Boolean(game))

  function playRandom() {
    const pool = filteredGames.length > 0 ? filteredGames : games
    const pick = pool[Math.floor(Math.random() * pool.length)]
    router.push(`/play/${pick.slug}`)
  }

  function clearFilters() {
    setCategory('All')
    router.push('/')
  }

  function removeQuery() {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('q')
    const next = params.toString()
    router.push(`/${next ? `?${next}` : ''}`)
  }

  function removeFavorites() {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('view')
    const next = params.toString()
    router.push(`/${next ? `?${next}` : ''}`)
  }

  const isBrowsing = !query && category === 'All' && !favoritesView
  const showFavoritesPrompt = favoritesView && !authLoading && !user
  const showFavoritesLoading = favoritesView && (authLoading || (Boolean(user) && personalLoading && favorites.length === 0))

  return (
    <main className="pb-4">
      <AnnouncementBanner announcements={announcements} />

      <section className="relative overflow-hidden">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-6 pt-12 sm:px-6 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:px-8 lg:pb-10 lg:pt-16">
          <div>
            <p className="eyebrow inline-flex items-center gap-2">
              <Sparkles size={13} /> Free browser arcade
            </p>
            <h1 className="mt-4 max-w-[640px] text-5xl font-bold leading-[1.02] tracking-[-.04em] text-foreground sm:text-6xl lg:text-7xl">
              Press play. <span className="text-gradient block">Instantly.</span>
            </h1>
            <p className="mt-5 max-w-[520px] text-base leading-7 text-muted-foreground sm:text-lg">
              {games.length} hand-picked browser games across action, puzzle, racing, shooting and two-player chaos. No downloads, no sign-up to play.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" className="h-12 rounded-xl px-5 text-sm font-semibold" onClick={playRandom}>
                <Dices data-icon="inline-start" /> Play a random game
              </Button>
              <a href="#polls" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-12 rounded-xl border-[#263244] bg-[#111827]/60 px-5 text-sm' })}>
                <Trophy data-icon="inline-start" /> Vote on the next game
              </a>
            </div>
            <dl className="mt-9 flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">Games</dt>
                <dd className="mt-1 text-2xl font-bold text-foreground">{games.length}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">Categories</dt>
                <dd className="mt-1 text-2xl font-bold text-foreground">{GAME_CATEGORIES.length - 1}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">Cost</dt>
                <dd className="mt-1 text-2xl font-bold text-cyan-300">Free</dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto hidden h-[340px] w-full max-w-[460px] sm:block" aria-hidden="true">
            <div className="absolute inset-0 rounded-[28px] bg-gradient-to-br from-cyan-400/10 via-transparent to-indigo-500/15 blur-2xl" />
            {featuredGames.slice(0, 3).map((game, index) => {
              const positions = [
                'left-0 top-2 z-20 w-[62%] rotate-[-4deg]',
                'right-0 top-16 z-10 w-[58%] rotate-[4deg]',
                'left-[16%] bottom-0 z-30 w-[56%] rotate-[1deg]',
              ]
              return (
                <div key={game.slug} className={`absolute overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-[0_24px_50px_rgba(0,0,0,.55)] ${positions[index]}`}>
                  <img src={game.thumbnail} alt="" className="aspect-[16/10] w-full object-cover" />
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="truncate text-xs font-semibold text-white">{game.title}</span>
                    <span className="size-1.5 rounded-full bg-cyan-300" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {isBrowsing && recentGames.length > 0 && (
        <ScrollStrip title="Recently played" subtitle="Jump back into your last games." items={recentGames} />
      )}

      {isBrowsing && (
        <ScrollStrip title="Featured games" subtitle="Hand-picked picks from the arcade." items={featuredGames} />
      )}

      <section id="games" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pt-12 sm:px-6 lg:px-8" aria-labelledby="games-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Browse the arcade</p>
            <h2 id="games-title" className="mt-2 text-3xl font-bold tracking-[-.03em] text-foreground sm:text-4xl">
              {query ? `Results for “${query}”` : favoritesView ? 'Your favorites' : category === 'All' ? 'All games' : `${category} games`}
            </h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
            {filteredGames.length} {filteredGames.length === 1 ? 'game' : 'games'}
          </span>
        </div>

        <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter games by category">
          {GAME_CATEGORIES.map((option) => (
            <Button
              key={option}
              type="button"
              variant={category === option ? 'default' : 'outline'}
              size="sm"
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold ${category === option ? '' : 'border-[#263244] bg-[#111827]/70 text-muted-foreground hover:border-cyan-400/40 hover:text-white'}`}
            >
              {option}
            </Button>
          ))}
        </div>

        {(query || favoritesView || category !== 'All') && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Active filters:</span>
            {query && (
              <button type="button" onClick={removeQuery} className="inline-flex items-center gap-1.5 rounded-full border border-[#263244] bg-[#111827] px-3 py-1 text-foreground transition hover:border-cyan-400/40">
                Search: {query} <X size={12} />
              </button>
            )}
            {favoritesView && (
              <button type="button" onClick={removeFavorites} className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-cyan-200 transition hover:border-cyan-300/60">
                <Heart size={12} className="fill-cyan-300 text-cyan-300" /> Favorites <X size={12} />
              </button>
            )}
            {category !== 'All' && (
              <button type="button" onClick={() => setCategory('All')} className="inline-flex items-center gap-1.5 rounded-full border border-[#263244] bg-[#111827] px-3 py-1 text-foreground transition hover:border-cyan-400/40">
                {category} <X size={12} />
              </button>
            )}
          </div>
        )}

        {showFavoritesLoading ? (
          <GridSkeleton />
        ) : showFavoritesPrompt ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl border border-[#1f2937] bg-[#111827] text-cyan-300">
              <Heart size={20} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-foreground">Log in to see your favorites</h3>
            <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
              Favorites are saved to your account so they are there on every device.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/login" className={buttonVariants({ className: 'h-10 rounded-xl px-4' })}>Log in</Link>
              <Link href="/signup" className={buttonVariants({ variant: 'outline', className: 'h-10 rounded-xl px-4' })}>Sign up</Link>
              <Button type="button" variant="ghost" className="h-10 rounded-xl px-4" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          </div>
        ) : filteredGames.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#1f2937] bg-[#111827]/40 px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl border border-[#1f2937] bg-[#111827] text-cyan-300">
              <SearchX size={20} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-foreground">
              {favoritesView ? 'No favorites here yet' : 'No games match those filters'}
            </h3>
            <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
              {favoritesView
                ? 'Tap the heart on any game card to save it here.'
                : 'Try a different category, clear the search, or take a chance on a random game.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button type="button" variant="outline" className="h-10 rounded-xl px-4" onClick={clearFilters}>
                Clear filters
              </Button>
              {favoritesView && (
                <Link href="/" className={buttonVariants({ className: 'h-10 rounded-xl px-4' })}>Browse games</Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredGames.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        )}
      </section>

      <section id="polls" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pt-16 sm:px-6 lg:px-8" aria-labelledby="polls-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Community</p>
            <h2 id="polls-title" className="mt-2 text-3xl font-bold tracking-[-.03em] text-foreground sm:text-4xl">
              Vote for the next game
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              You choose what gets built next. Log in to cast one vote per poll — you can switch your vote while a poll is open.
            </p>
          </div>
          <Link href="/polls" className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 transition hover:text-cyan-200">
            All polls &amp; results <Trophy size={14} />
          </Link>
        </div>

        {dataLoading ? (
          <div className="panel rounded-2xl p-6">
            <Skeleton className="h-5 w-32 rounded-md bg-[#1b2537]" />
            <Skeleton className="mt-4 h-8 w-3/4 rounded-md bg-[#1b2537]" />
            <div className="mt-5 flex flex-col gap-2.5">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-xl bg-[#1b2537]" />
              ))}
            </div>
          </div>
        ) : activePolls.length === 0 ? (
          <div className="panel rounded-2xl p-6 text-center sm:p-8">
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl border border-[#1f2937] bg-[#111827] text-cyan-300">
              <Trophy size={18} />
            </span>
            <p className="mt-4 text-base font-semibold text-foreground">No active poll right now</p>
            <p className="mt-1.5 text-sm text-muted-foreground">Check the archive to see how past votes turned out.</p>
            <Link href="/polls" className={buttonVariants({ variant: 'outline', className: 'mt-4 h-10 rounded-xl px-4' })}>
              View poll archive
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {activePolls.slice(0, 2).map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        )}
      </section>

      <AnnouncementsHistory announcements={announcements} loading={dataLoading} />
    </main>
  )
}
