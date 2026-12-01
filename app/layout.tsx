import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import './globals.css'
import { LORNET_LOGO_SOURCE } from '@/components/lornet-brand'

export const metadata: Metadata = {
  title: { default: 'Lornet — Describe it. See it. It’s live.', template: '%s | Lornet' },
  description: 'Describe a website in plain English, refine a live preview, and publish when you’re ready.',
  generator: 'Next.js',
  icons: {
    icon: [{ url: LORNET_LOGO_SOURCE, type: 'image/png' }],
    shortcut: LORNET_LOGO_SOURCE,
    apple: LORNET_LOGO_SOURCE,
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAFAF8' },
    { media: '(prefers-color-scheme: dark)', color: '#0F1115' },
  ],
  userScalable: true,
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const cookieStore = await cookies()
  const savedTheme = cookieStore.get('lornet-theme')?.value
  const theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : undefined

  return (
    <html lang="en" data-theme={theme} className={theme === 'dark' ? 'dark' : theme === 'light' ? 'light' : undefined}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
