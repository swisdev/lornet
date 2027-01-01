import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/lib/auth'
import { buttonVariants } from '@/components/ui/button'
import { AdminDashboard } from '@/components/admin/admin-dashboard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
}

function AccessDenied({ signedIn, backendReachable }: { signedIn: boolean; backendReachable: boolean }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-200">
        <ShieldAlert size={24} />
      </span>
      <p className="eyebrow mt-6 text-rose-300">403 — Unauthorized</p>
      <h1 className="mt-2 text-4xl font-bold tracking-[-.03em] text-foreground">Admins only</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        {signedIn
          ? 'Your account does not have admin access. Only the Lornet Games owner account can manage announcements and polls.'
          : backendReachable
            ? 'You need to log in with the admin account to open this page.'
            : 'The account service is temporarily unavailable, so admin access could not be verified. Please try again in a moment.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className={buttonVariants({ variant: 'outline', className: 'h-10 rounded-xl px-4' })}>
          <ArrowLeft data-icon="inline-start" /> Back to games
        </Link>
        {!signedIn && backendReachable && (
          <Link href="/login" className={buttonVariants({ className: 'h-10 rounded-xl px-4' })}>
            Log in
          </Link>
        )}
      </div>
    </main>
  )
}

export default async function AdminPage() {
  let email: string | null = null
  let backendReachable = true
  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    email = data.user?.email ?? null
  } catch {
    backendReachable = false
  }

  if (!email || !isAdminEmail(email)) {
    return <AccessDenied signedIn={Boolean(email)} backendReachable={backendReachable} />
  }

  return <AdminDashboard adminEmail={email} />
}
