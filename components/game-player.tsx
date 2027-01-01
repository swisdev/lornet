'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Expand,
  ExternalLink,
  Gamepad2,
  Heart,
  Keyboard,
  LoaderCircle,
  RefreshCw,
  Share2,
  ShieldAlert,
  Shrink,
  Theater,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth, useGamesData } from '@/components/providers'
import { GameCard } from '@/components/game-card'
import { Button } from '@/components/ui/button'
import type { Game } from '@/lib/games'
import { SITE_URL } from '@/lib/site'

const SHARE_ORIGIN = SITE_URL

export function GamePlayer({ game, related }: { game: Game; related: Game[] }) {
  const router = useRouter()
  const { user } = useAuth()
  const { favorites, toggleFavorite, recordPlayed } = useGamesData()
  const [reloadKey, setReloadKey] = useState(0)
  const [frameReady, setFrameReady] = useState(false)
  const [theaterMode, setTheaterMode] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const screenRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const isFavorite = favorites.includes(game.slug)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const state = frameRef.current?.contentDocument?.readyState
        if (state === 'complete' || state === 'interactive') setFrameReady(true)
      } catch {
        setFrameReady(true)
      }
    }, 900)
    return () => window.clearTimeout(timer)
  }, [reloadKey, game.slug])

  useEffect(() => {
    recordPlayed(game.slug)
  }, [game.slug, recordPlayed])

  useEffect(() => {
    setFrameReady(false)
    setHelpOpen(false)
  }, [game.slug])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (helpOpen) {
        setHelpOpen(false)
        return
      }
      if (theaterMode) setTheaterMode(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [helpOpen, theaterMode])

  useEffect(() => {
    const handleFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handleFullscreen)
    return () => document.removeEventListener('fullscreenchange', handleFullscreen)
  }, [])

  useEffect(() => {
    if (!theaterMode) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [theaterMode])

  const reloadGame = useCallback(() => {
    setFrameReady(false)
    setHelpOpen(false)
    setReloadKey((key) => key + 1)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await screenRef.current?.requestFullscreen()
      }
    } catch {
      toast.error('Fullscreen is not available in this browser.')
    }
  }, [])

  const shareGame = useCallback(async () => {
    const url = `${SHARE_ORIGIN}/play/${game.slug}`
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Share link copied to clipboard!')
    } catch {
      window.prompt('Copy this link:', url)
    }
  }, [game.slug])

  async function handleFavorite() {
    if (!user) {
      toast.error('Sign in to save favorites.', {
        action: { label: 'Log in', onClick: () => router.push('/login') },
      })
      return
    }
    try {
      await toggleFavorite(game.slug)
      toast.success(isFavorite ? `Removed ${game.title} from favorites` : `Saved ${game.title} to favorites`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update favorites.')
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-white">
          <ArrowLeft size={15} /> All games
        </Link>
        <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">www.lornet.xyz/games/play/{game.slug}</span>
      </div>

      <div className={theaterMode ? 'fixed inset-0 z-50 flex flex-col gap-2 bg-[#05080f] p-3 sm:p-5' : ''}>
        {theaterMode && (
          <div className="flex shrink-0 items-center justify-between gap-3">
            <p className="truncate text-sm font-semibold text-white">
              {game.title} <span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">Theater mode</span>
            </p>
            <Button type="button" variant="outline" size="sm" className="h-9 rounded-lg" onClick={() => setTheaterMode(false)}>
              <Shrink data-icon="inline-start" /> Exit theater (Esc)
            </Button>
          </div>
        )}

        <div
          ref={screenRef}
          className={
            theaterMode
              ? 'relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-[#1f2937] bg-black'
              : 'relative aspect-video w-full overflow-hidden rounded-2xl border border-[#1f2937] bg-black shadow-[0_24px_60px_rgba(0,0,0,.45)]'
          }
        >
          <iframe
            ref={frameRef}
            key={reloadKey}
            src={game.embedUrl}
            title={`${game.title} — playable game`}
            className="absolute inset-0 size-full border-0"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock"
            allow="fullscreen; autoplay; gamepad"
            referrerPolicy="no-referrer"
            onLoad={() => setFrameReady(true)}
          />
          {!frameReady && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#070b14] text-sm text-muted-foreground">
              <LoaderCircle className="animate-spin text-cyan-300" size={22} />
              Loading {game.title}…
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1f2937] bg-[#111827] p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="ghost" size="sm" className="h-9 rounded-lg" onClick={() => void toggleFullscreen()}>
              {isFullscreen ? <Shrink data-icon="inline-start" /> : <Expand data-icon="inline-start" />}
              {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-9 rounded-lg" onClick={reloadGame}>
              <RefreshCw data-icon="inline-start" /> Reload
            </Button>
            <Button
              type="button"
              variant={theaterMode ? 'secondary' : 'ghost'}
              size="sm"
              aria-pressed={theaterMode}
              className="h-9 rounded-lg"
              onClick={() => setTheaterMode((value) => !value)}
            >
              <Theater data-icon="inline-start" /> Theater mode
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={isFavorite}
              className={`h-9 rounded-lg ${isFavorite ? 'text-cyan-200' : ''}`}
              onClick={() => void handleFavorite()}
            >
              <Heart data-icon="inline-start" className={isFavorite ? 'fill-cyan-300 text-cyan-300' : undefined} />
              {isFavorite ? 'Favorited' : 'Favorite'}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-9 rounded-lg" onClick={() => void shareGame()}>
              <Share2 data-icon="inline-start" /> Share link
            </Button>
          </div>
        </div>

        {helpOpen && (
          <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-amber-300/25 bg-amber-300/[.06] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-200" />
              <div>
                <p className="text-sm font-semibold text-amber-100">Game not loading?</p>
                <p className="mt-0.5 text-sm leading-6 text-amber-100/80">
                  Some games refuse to load inside an embed. Try reloading, or open the game in its own tab. Your progress here is safe.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-lg" onClick={reloadGame}>Retry</Button>
              <a
                href={game.embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-200 px-3 text-xs font-semibold text-[#1c1403] transition hover:bg-amber-100"
              >
                Open in new tab <ExternalLink size={13} />
              </a>
            </div>
          </div>
        )}
      </div>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[.12em] text-cyan-200">
              {game.category}
            </span>
            {game.featured && (
              <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[.12em] text-amber-200">
                Featured
              </span>
            )}
          </div>
          <h1 className="mt-3 text-4xl font-bold tracking-[-.035em] text-foreground sm:text-5xl">{game.title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{game.description}</p>
          <button
            type="button"
            onClick={() => setHelpOpen((open) => !open)}
            className="mt-4 text-xs font-medium text-muted-foreground underline decoration-dotted underline-offset-4 transition-colors hover:text-cyan-200"
          >
            Game not loading?
          </button>
        </div>

        <aside className="panel rounded-2xl p-5">
          <div className="flex items-center gap-2 text-cyan-300">
            <Keyboard size={16} />
            <h2 className="text-sm font-semibold text-foreground">Controls guide</h2>
          </div>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{game.controls}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#1f2937] pt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-2"><Gamepad2 size={14} className="text-cyan-300" /> Works with keyboard</span>
            <span className="flex items-center gap-2"><Expand size={14} className="text-cyan-300" /> Supports fullscreen</span>
          </div>
        </aside>
      </section>

      {related.length > 0 && (
        <section className="mt-14" aria-labelledby="related-title">
          <h2 id="related-title" className="text-2xl font-bold tracking-[-.02em] text-foreground">More like this</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <GameCard key={item.slug} game={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
