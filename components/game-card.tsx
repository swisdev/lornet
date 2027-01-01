'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Heart, Play } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth, useGamesData } from '@/components/providers'
import { Button } from '@/components/ui/button'
import type { Game } from '@/lib/games'

export function GameCard({ game }: { game: Game }) {
  const router = useRouter()
  const { user } = useAuth()
  const { favorites, toggleFavorite } = useGamesData()
  const isFavorite = favorites.includes(game.slug)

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
    <article className="game-card h-full">
      <Link href={`/play/${game.slug}`} className="flex h-full flex-col focus-visible:outline-none">
        <div className="game-thumb">
          <img
            src={game.thumbnail}
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="size-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <span className="absolute left-3 top-3 z-10 rounded-full border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[.12em] text-cyan-200 backdrop-blur">
            {game.category}
          </span>
          <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-lg bg-cyan-300 px-3 py-1.5 text-xs font-semibold text-[#041318] opacity-0 transition-opacity group-hover:opacity-100">
            <Play size={12} className="fill-current" /> Play now
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="text-[17px] font-bold leading-tight tracking-[-.01em] text-foreground">{game.title}</h3>
          <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-muted-foreground">{game.description}</p>
        </div>
      </Link>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => void handleFavorite()}
        aria-label={isFavorite ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
        aria-pressed={isFavorite}
        className="absolute right-3 top-3 z-20 size-9 rounded-full border border-white/10 bg-black/50 text-slate-200 backdrop-blur hover:border-cyan-400/50 hover:bg-black/70 hover:text-cyan-200"
      >
        <Heart className={isFavorite ? 'fill-cyan-300 text-cyan-300' : undefined} />
      </Button>
    </article>
  )
}
