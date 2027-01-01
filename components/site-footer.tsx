import Link from 'next/link'
import { SiteLogo } from '@/components/site-logo'

export function SiteFooter() {
  return (
    <footer className="border-t border-[#1f2937] bg-[#0a0e17]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="max-w-sm">
            <SiteLogo />
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Instant-play browser games with zero downloads. New picks and community-voted games land here regularly.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-3" aria-label="Footer navigation">
            <div className="flex flex-col gap-2.5">
              <span className="eyebrow text-[10px] text-muted-foreground">Play</span>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/">All games</Link>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/?view=favorites">Favourites</Link>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/#polls">Vote on games</Link>
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="eyebrow text-[10px] text-muted-foreground">Community</span>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/polls">Polls &amp; results</Link>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/#announcements">Updates</Link>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/signup">Create account</Link>
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="eyebrow text-[10px] text-muted-foreground">Account</span>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/login">Log in</Link>
              <Link className="text-muted-foreground transition-colors hover:text-white" href="/admin">Admin</Link>
            </div>
          </nav>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#1f2937] pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} Lornet Games. Play something good.</span>
          <span className="font-mono text-[11px] text-muted-foreground/80">www.lornet.xyz/games</span>
        </div>
      </div>
    </footer>
  )
}
