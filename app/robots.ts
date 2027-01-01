import type { MetadataRoute } from 'next'
import { SITE_ORIGIN, SITE_URL, withBasePath } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: [withBasePath('/admin'), withBasePath('/auth/')] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_ORIGIN,
  }
}
