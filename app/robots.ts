import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/auth/'] }],
    sitemap: 'https://games.lornet.xyz/sitemap.xml',
    host: 'https://games.lornet.xyz',
  }
}
