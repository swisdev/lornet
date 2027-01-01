import type { MetadataRoute } from 'next'
import { games } from '@/lib/games'

const base = 'https://games.lornet.xyz'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/polls`, changeFrequency: 'weekly', priority: 0.5 },
    ...games.map((game) => ({
      url: `${base}/play/${game.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}
