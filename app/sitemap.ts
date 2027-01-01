import type { MetadataRoute } from 'next'
import { games } from '@/lib/games'
import { SITE_URL } from '@/lib/site'

const base = SITE_URL

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${base}`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/polls`, changeFrequency: 'weekly', priority: 0.5 },
    ...games.map((game) => ({
      url: `${base}/play/${game.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}
