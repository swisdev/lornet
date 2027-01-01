'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, Heart, LoaderCircle, Mail, ShieldCheck, Sparkles, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { withBasePath } from '@/lib/site'
import { useAuth } from '@/components/providers'
import { Button } from '@/components/ui/button'

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('The account service is unavailable')), ms)
    Promise.resolve(promise).then(
      (value) => { clearTimeout(timer); resolve(value) },
      (reason) => { clearTimeout(timer); reject(reason) },
    )
  })
}

function authErrorMessage(error: unknown) {
  const raw = (error instanceof Error ? error.message : typeof error === 'string' ? error : '').toLowerCase()
  if (raw.includes('invalid login credentials') || raw.includes('user not found')) return 'Incorrect email or password. Please try again.'
  if (raw.includes('email not confirmed')) return 'Please confirm your email first — check your inbox for the link.'
  if (raw.includes('already registered') || raw.includes('already been registered')) return 'An account with that email already exists. Try logging in instead.'
  if (raw.includes('weak') || raw.includes('password should be')) return 'Choose a stronger password (at least 8 characters).'
  if (raw.includes('unable to validate email') || raw.includes('invalid email')) return 'That email address does not look right.'
  if (raw.includes('rate limit') || raw.includes('too many')) return 'Too many attempts. Please wait a moment and try again.'
  if (raw.includes('fetch') || raw.includes('network') || raw.includes('failed')) return 'The account service is temporarily unavailable. Please try again in a moment.'
  return 'Something went wrong. Please try again in a moment.'
}

const perks = [
  { icon: Heart, title: 'Save favorites', text: 'One tap to keep your best games handy on any device.' },
  { icon: Sparkles, title: 'Pick up where you left off', text: 'Your recently played strip follows you around.' },
  { icon: Trophy, title: 'Vote on what is next', text: 'Help choose the next game added to the portal.' },
]

export function AuthForm({ mode }: { mode: 'login' | 'signup' }) {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!loading && user) router.replace('/')
  }, [loading, router, user])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const supabase = createClient()
      const normalizedEmail = email.trim().toLowerCase()
      if (mode === 'signup') {
        const { data, error: signupError } = await withTimeout(
          supabase.auth.signUp({
            email: normalizedEmail,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}${withBasePath('/auth/callback')}`,
            },
          }),
          6000,
        )
        if (signupError) throw signupError
        if (!data.session) {
          setNotice('Almost there! Check your email for a confirmation link, then log in.')
          setPassword('')
          return
        }
        toast.success('Welcome to Lornet Games!')
        router.replace('/')
        router.refresh()
        return
      }

      const { error: loginError } = await withTimeout(supabase.auth.signInWithPassword({ email: normalizedEmail, password }), 6000)
      if (loginError) throw loginError
      toast.success('Welcome back!')
      router.replace('/')
      router.refresh()
    } catch (cause) {
      setError(authErrorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <main className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.02fr_.98fr] lg:px-8 lg:py-16">
      <section className="hidden lg:block">
        <p className="eyebrow">Lornet Games account</p>
        <h1 className="mt-4 max-w-[520px] text-5xl font-bold leading-[1.05] tracking-[-.035em] text-foreground">
          {isLogin ? 'Welcome back, player.' : 'Create your player profile.'}
        </h1>
        <p className="mt-5 max-w-[460px] text-base leading-7 text-muted-foreground">
          {isLogin
            ? 'Log in to see your favorites, keep your game history and vote on which game gets built next.'
            : 'Signing up takes a few seconds. Save favorites, vote in community polls and never lose your favorite picks.'}
        </p>
        <ul className="mt-8 flex flex-col gap-4">
          {perks.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-[#1f2937] bg-[#111827] text-cyan-300">
                <Icon size={17} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">{title}</span>
                <span className="block text-sm leading-6 text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex gap-3">
          {['neon-snake', 'star-drift', 'pixel-paddle'].map((slug) => (
            <img key={slug} src={withBasePath(`/images/games/${slug}.png`)} alt="" aria-hidden="true" className="h-20 w-32 rounded-xl border border-[#1f2937] object-cover shadow-lg" />
          ))}
        </div>
      </section>

      <section className="panel rounded-2xl p-6 sm:p-8">
        <span className="flex size-11 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
          <ShieldCheck size={20} />
        </span>
        <p className="eyebrow mt-6 text-[10px]">{isLogin ? 'Log in' : 'Sign up'}</p>
        <h2 className="mt-1.5 text-3xl font-bold tracking-[-.03em] text-foreground">{isLogin ? 'Log in to play' : 'Create an account'}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {isLogin ? 'Enter your email and password to continue.' : 'Use an email and a password of at least 8 characters.'}
        </p>

        {notice && (
          <div role="status" className="mt-5 flex items-start gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-3 text-sm leading-6 text-cyan-100">
            <Check size={16} className="mt-1 shrink-0" /> {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="field-input"
              placeholder="you@example.com"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-slate-200">
            Password
            <input
              type="password"
              required
              minLength={8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field-input"
              placeholder="At least 8 characters"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5 text-sm leading-6 text-rose-200">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={busy} className="mt-1 h-11 w-full rounded-xl text-sm font-semibold">
            {busy ? <LoaderCircle className="animate-spin" data-icon /> : <ArrowRight data-icon="inline-end" />}
            {isLogin ? 'Log in' : 'Create account'}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-[#1f2937]" /> or <span className="h-px flex-1 bg-[#1f2937]" />
        </div>

        <div className="flex flex-col gap-2.5">
          <Button type="button" variant="outline" disabled className="h-11 w-full justify-between rounded-xl opacity-70" aria-label="Continue with Google (coming soon)">
            <span className="inline-flex items-center gap-2"><span className="font-semibold">G</span> Continue with Google</span>
            <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">Soon</span>
          </Button>
          <Button type="button" variant="outline" disabled className="h-11 w-full justify-between rounded-xl opacity-70" aria-label="Email me a magic link (coming soon)">
            <span className="inline-flex items-center gap-2"><Mail size={16} /> Email me a magic link</span>
            <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">Soon</span>
          </Button>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {isLogin ? 'New to Lornet Games?' : 'Already have an account?'}{' '}
          <Link href={isLogin ? '/signup' : '/login'} className="font-semibold text-cyan-300 hover:text-cyan-200">
            {isLogin ? 'Sign up' : 'Log in'}
          </Link>
        </p>
        <p className="mt-5 border-t border-[#1f2937] pt-4 text-center text-xs leading-5 text-muted-foreground/80">
          By continuing you agree to play nice and keep your account details private.
        </p>
      </section>
    </main>
  )
}
