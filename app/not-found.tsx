import Link from 'next/link'
import { Gamepad2 } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
        <Gamepad2 size={24} />
      </span>
      <p className="eyebrow mt-6">Error 404</p>
      <h1 className="mt-2 text-4xl font-bold tracking-[-.03em] text-foreground">Game over — page not found</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        This page does not exist. Head back to the arcade and pick another game.
      </p>
      <Link href="/" className={buttonVariants({ className: 'mt-6 h-11 rounded-xl px-5' })}>
        Back to all games
      </Link>
    </main>
  )
}
