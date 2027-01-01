import Link from 'next/link'
import { Gamepad2 } from 'lucide-react'

export function SiteLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group inline-flex shrink-0 items-center gap-2.5" aria-label="Lornet Games home">
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-[#041318] shadow-[0_0_24px_rgba(34,211,238,.35)] transition-transform duration-200 group-hover:scale-105">
        <Gamepad2 size={19} strokeWidth={2.4} />
      </span>
      {!compact && (
        <span className="text-[17px] font-bold leading-none tracking-[-.02em] text-foreground">
          Lornet <span className="text-gradient">Games</span>
        </span>
      )}
    </Link>
  )
}
