import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'
import { Providers } from '@/components/providers'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SITE_ORIGIN, SITE_URL } from '@/lib/site'

const siteUrl = SITE_URL
const title = 'Lornet Games — Play instantly in your browser'
const description = 'Lornet Games is a fast, free browser arcade. Jump into action, shooter, racing, puzzle, sports and two-player games instantly — no downloads, no stress.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: title, template: '%s | Lornet Games' },
  description,
  applicationName: 'Lornet Games',
  keywords: ['Lornet Games', 'browser games', 'free online games', 'instant play games', 'html5 games', 'unblocked games'],
  alternates: { canonical: siteUrl },
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: 'Lornet Games',
    title,
    description,
    images: [{ url: `${siteUrl}/images/og-cover.png`, width: 1200, height: 630, alt: 'Lornet Games — play instantly' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [`${siteUrl}/images/og-cover.png`],
  },
  icons: {
    icon: `${siteUrl}/icon.png`,
    apple: `${siteUrl}/icon.png`,
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#0B0F19',
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth">
      <body className="antialiased">
        <Providers>
          <TooltipProvider delay={200}>
            <div className="flex min-h-screen flex-col">
              <SiteHeader />
              <div className="flex-1">{children}</div>
              <SiteFooter />
            </div>
            <Toaster position="bottom-right" richColors closeButton />
          </TooltipProvider>
        </Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
