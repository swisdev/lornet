'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, LoaderCircle, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { LornetBrand } from '@/components/lornet-brand'

function getAuthMessage(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : ''
  if (message.includes('invalid login credentials') || message.includes('user not found')) return 'That email and password combination did not match.'
  if (message.includes('email not confirmed')) return 'Please confirm your email using the link we sent you.'
  if (message.includes('password') && (message.includes('weak') || message.includes('least'))) return 'Choose a stronger password and try again.'
  if (message.includes('rate limit') || message.includes('too many requests')) return 'Too many attempts. Please wait a moment and try again.'
  return 'We could not complete that request. Please try again.'
}

export function AuthPage({ initialMode = 'signin' }: { initialMode?: 'signin' | 'signup' }) {
  const router = useRouter()
  const supabase = useMemo(() => {
    if (typeof window === 'undefined') return null
    try { return createClient() } catch { return null }
  }, [])
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const routeUser = async () => {
      if (!supabase) { setReady(true); return }
      const { data: { user } } = await supabase.auth.getUser()
      if (!active) return
      if (user) router.replace('/')
      else setReady(true)
    }
    void routeUser()
    const { data: listener } = supabase?.auth.onAuthStateChange(() => { void routeUser() }) || { data: { subscription: { unsubscribe() {} } } }
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [router, supabase])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!supabase) { setError('Sign-in is unavailable right now. Please check the Supabase connection.'); return }
    setBusy(true)
    try {
      const normalizedEmail = email.trim().toLowerCase()
      if (mode === 'signup') {
        const { data, error: signupError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth/callback` },
        })
        if (signupError) throw signupError
        if (!data.session) {
          setNotice('Check your email for a confirmation link, then sign in here.')
          setMode('signin')
          setPassword('')
          return
        }
        router.replace('/')
        return
      }

      const { error: signinError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
      if (signinError) throw signinError
      router.replace('/')
    } catch (cause) {
      setError(getAuthMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  if (!ready) {
    return (
      <main className="lornet-auth flex min-h-screen items-center justify-center">
        <LoaderCircle className="animate-spin text-[#7fd1ff]" size={22}/>
        <span className="sr-only">Checking your account</span>
      </main>
    )
  }

  return (
    <main className="lornet-auth min-h-screen px-5 py-8">
      <header className="mx-auto flex max-w-[1220px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Lornet home"><LornetBrand /></Link>
        <Link href="/" className="inline-flex items-center gap-2 text-[12px] text-[#93a5c4] transition-colors hover:text-white"><ArrowLeft size={14}/> Back to network</Link>
      </header>

      <div className="mx-auto grid max-w-[1060px] items-center gap-12 py-12 md:min-h-[calc(100vh-130px)] md:grid-cols-[1fr_420px] md:gap-16 md:py-0">
        <section className="hidden md:block">
          <span className="gegamo-chip">Lornet account</span>
          <h1 className="mt-6 max-w-[460px] text-[52px] font-semibold leading-[1.02] tracking-[-.045em] text-[#f7f9ff]">
            {mode === 'signin' ? <>Welcome <span className="text-gradient-cyan block">back.</span></> : <>Join the <span className="text-gradient-cyan block">network.</span></>}
          </h1>
          <p className="mt-6 max-w-[400px] text-[15px] leading-8 text-[#93a5c4]">
            {mode === 'signin' ? 'Sign in to see your account and every live project across the Lornet network.' : 'Create an account with your email to stay connected across the network.'}
          </p>
          <div className="mt-10 flex flex-wrap gap-3 text-[11px] text-[#93a5c4]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.03] px-3 py-2"><ShieldCheck size={14} className="text-[#7fd1ff]"/> Secure account access</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.03] px-3 py-2"><span className="size-1.5 rounded-full bg-[#7fd1ff] particle-dot"/> Live network</span>
          </div>
        </section>

        <section className="auth-card rounded-[22px] p-7 sm:p-9">
          <span className="flex size-11 items-center justify-center rounded-xl border border-[#7fd1ff]/25 bg-[#7fd1ff]/10 text-[#9edcff]"><ShieldCheck size={20}/></span>
          <p className="mt-6 font-mono text-[10px] font-semibold uppercase tracking-[.2em] text-[#7fd1ff]">{mode === 'signin' ? 'Sign in' : 'Create account'}</p>
          <h2 className="mt-2 text-[28px] font-semibold tracking-[-.035em] text-[#f7f9ff]">{mode === 'signin' ? 'Welcome back' : 'Create an account'}</h2>
          <p className="mt-2 text-[13px] leading-6 text-[#93a5c4]">{mode === 'signin' ? 'Sign in to continue to the network.' : 'Join the Lornet network with your email.'}</p>

          <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-[12px] font-medium text-[#b9c8dd]">
              Email address
              <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="auth-input" placeholder="you@example.com"/>
            </label>
            <label className="flex flex-col gap-2 text-[12px] font-medium text-[#b9c8dd]">
              Password
              <input type="password" required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="auth-input" placeholder="At least 8 characters"/>
            </label>
            {notice && <p role="status" className="rounded-xl border border-[#7fd1ff]/20 bg-[#7fd1ff]/10 px-3.5 py-2.5 text-[12px] leading-5 text-[#a9e2ff]">{notice}</p>}
            {error && <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-[12px] leading-5 text-[#ffb3bd]">{error}</p>}
            <button disabled={busy} className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-[#7fd1ff] text-[13px] font-semibold text-[#04101f] shadow-[0_0_30px_rgba(107,185,255,.25)] transition hover:bg-[#a9e2ff] disabled:opacity-60">
              {busy && <LoaderCircle size={15} className="animate-spin"/>}{mode === 'signin' ? 'Sign in' : 'Create account'}<ArrowUpRight size={14}/>
            </button>
          </form>

          <p className="mt-5 text-center text-[12px] text-[#8193af]">
            {mode === 'signin' ? 'New to Lornet?' : 'Already have an account?'}{' '}
            <button type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setNotice('') }} className="font-semibold text-[#7fd1ff] hover:text-[#a9e2ff]">{mode === 'signin' ? 'Create an account' : 'Sign in'}</button>
          </p>
          <p className="mt-6 border-t border-white/[.07] pt-5 text-center text-[11px] leading-5 text-[#6f809a]">If your account is an administrator, you&apos;ll be taken to the Lornet workspace after signing in.</p>
        </section>
      </div>
    </main>
  )
}
