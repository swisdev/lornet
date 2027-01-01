import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { GamePlayer } from '@/components/game-player'
import { games, getGameBySlug, getRelatedGames } from '@/lib/games'
import { SITE_ORIGIN, SITE_URL } from '@/lib/site'

export const dynamicParams = false

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const game = getGameBySlug(slug)
  if (!game) return { title: 'Game not found' }
  const url = `${SITE_URL}/play/${game.slug}`
  return {
    title: `${game.title} — Play free online`,
    description: game.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${game.title} | Lornet Games`,
      description: game.description,
      url,
      type: 'website',
      images: [{ url: `${SITE_ORIGIN}${game.thumbnail}`, alt: game.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${game.title} | Lornet Games`,
      description: game.description,
      images: [`${SITE_ORIGIN}${game.thumbnail}`],
    },
  }
}

export default async function PlayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const game = getGameBySlug(slug)
  if (!game) notFound()
  return <GamePlayer game={game} related={getRelatedGames(game)} />
}
