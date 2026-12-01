'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Menu, PencilLine, Rocket, WandSparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { LornetBrand } from '@/components/lornet-brand'
import { ThemeToggle } from '@/components/theme-toggle'
import { BuilderWorkspace } from '@/components/builder-workspace'

const examples = [
  'A bakery in Lisbon',
  'My photography portfolio',
  'A landing page for my app',
  'A yoga studio with class booking',
]

async function recordHomeView() {
  const response = await fetch('/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ projectId: null, title: 'Lornet Website Builder', eventType: 'visit' }),
    keepalive: true,
  })
  if (!response.ok) throw new Error('Unable to record this visit')
  return response.json()
}

function PromptComposer({ initialPrompt, onGenerate }: { initialPrompt: string; onGenerate: (prompt: string) => void }) {
  const [prompt, setPrompt] = useState(initialPrompt)
  const [placeholder, setPlaceholder] = useState('')
  const [placeholderIndex, setPlaceholderIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const [exampleToType, setExampleToType] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (focused || prompt || exampleToType) return
    const phrase = examples[placeholderIndex]
    let position = 0
    let timer: ReturnType<typeof setTimeout>

    const erase = () => {
      position -= 1
      setPlaceholder(phrase.slice(0, Math.max(0, position)))
      if (position <= 0) {
        timer = setTimeout(() => setPlaceholderIndex((current) => (current + 1) % examples.length), 250)
      } else {
        timer = setTimeout(erase, 24)
      }
    }

    const type = () => {
      position += 1
      setPlaceholder(phrase.slice(0, position))
      if (position >= phrase.length) {
        timer = setTimeout(erase, 1300)
      } else {
        timer = setTimeout(type, 52)
      }
    }

    timer = setTimeout(type, 450)
    return () => clearTimeout(timer)
  }, [exampleToType, focused, placeholderIndex, prompt])

  useEffect(() => {
    if (!exampleToType) return
    const example = exampleToType
    let position = 0
    setPrompt('')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPrompt(example)
      setExampleToType(null)
      return
    }
    const timer = setInterval(() => {
      position += 1
      setPrompt(example.slice(0, position))
      if (position >= example.length) {
        clearInterval(timer)
        setExampleToType(null)
      }
    }, 22)
    return () => clearInterval(timer)
  }, [exampleToType])

  function chooseExample(example: string) {
    setNotice('')
    setFocused(true)
    setExampleToType(example)
    textareaRef.current?.focus()
  }

  function handlePromptChange(value: string) {
    setExampleToType(null)
    setNotice('')
    setPrompt(value.slice(0, 1000))
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!prompt.trim()) {
      setNotice('Describe your idea or choose an example to get started.')
      return
    }
    onGenerate(prompt.trim())
  }

  return (
    <div className="mx-auto w-full max-w-[820px]">
      <Card className="builder-prompt-card rounded-2xl border border-border bg-card">
        <CardHeader className="gap-1 px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
          <CardTitle className="text-base font-semibold">What would you like to make?</CardTitle>
          <CardDescription className="text-sm">A sentence is enough. Add details as you go.</CardDescription>
        </CardHeader>
        <CardContent className="px-5 pb-5 sm:px-6 sm:pb-6">
          <form onSubmit={generate}>
            <Field>
              <FieldLabel htmlFor="site-prompt" className="sr-only">Describe the website you want</FieldLabel>
              <div className="relative">
                <Textarea
                  ref={textareaRef}
                  id="site-prompt"
                  value={prompt}
                  onChange={(event) => handlePromptChange(event.target.value)}
                  onFocus={() => { setFocused(true); setNotice('') }}
                  onBlur={() => setFocused(false)}
                  maxLength={1000}
                  className="builder-prompt-input min-h-[132px] resize-y border-0 bg-transparent px-0 py-1 pr-2 text-lg leading-7 shadow-none focus-visible:ring-0"
                  aria-describedby="prompt-hint"
                />
                {!prompt && !focused && <div aria-hidden="true" className="builder-placeholder pointer-events-none absolute inset-x-0 top-1 whitespace-pre-wrap text-lg leading-7 text-muted-foreground"><span>{placeholder}</span><span className="builder-caret" /></div>}
              </div>
            </Field>
            <div className="mt-4 flex flex-col-reverse items-start justify-between gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
              <p id="prompt-hint" className="text-xs text-muted-foreground">No account needed to try your first idea.</p>
              <Button type="submit" className="builder-generate-button w-full sm:w-auto" data-icon="inline-end">Generate <ArrowRight data-icon="inline-end" /></Button>
            </div>
            {notice && <p className="mt-4 rounded-xl border border-border bg-muted px-3.5 py-3 text-sm text-muted-foreground" role="status" aria-live="polite">{notice}</p>}
          </form>
        </CardContent>
      </Card>
      <div className="mt-4 flex flex-wrap gap-2" aria-label="Example prompts">
        {examples.map((example) => <Button key={example} type="button" variant="outline" className="h-11 rounded-full border-border bg-surface px-4 text-sm font-medium text-muted-foreground hover:border-accent hover:bg-accent-soft hover:text-foreground" onClick={() => chooseExample(example)}>{example}</Button>)}
      </div>
    </div>
  )
}

function StepsSection() {
  const steps = [
    { icon: PencilLine, title: 'Describe', text: 'Tell us what you need in your own words.' },
    { icon: WandSparkles, title: 'Refine', text: 'Make changes by chatting or editing text directly.' },
    { icon: Rocket, title: 'Publish', text: 'Share a live link when your site is ready.' },
  ]
  return (
    <section id="how-it-works" className="mx-auto w-full max-w-[1120px] px-5 py-20 sm:px-8 sm:py-24" aria-labelledby="steps-title">
      <div className="max-w-[620px]">
        <p className="eyebrow">A simple way to get online</p>
        <h2 id="steps-title" className="mt-3 text-3xl font-semibold tracking-[-.04em] sm:text-4xl">From first thought to live site.</h2>
      </div>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, index) => <Card key={title} className="builder-step-card rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><Icon className="builder-step-icon size-5" strokeWidth={1.8}/></div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[.16em] text-muted-foreground">Step 0{index + 1}</p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-.025em]">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
        </Card>)}
      </div>
    </section>
  )
}

function PricingTeaser() {
  return (
    <section id="pricing" className="mx-auto w-full max-w-[1120px] px-5 pb-20 sm:px-8 sm:pb-24" aria-labelledby="pricing-title">
      <Card className="builder-pricing-card flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="eyebrow">Straightforward plans</p>
          <h2 id="pricing-title" className="mt-2 text-2xl font-semibold tracking-[-.035em]">Start free. Upgrade only if you need more.</h2>
          <p className="mt-2 max-w-[590px] text-sm leading-6 text-muted-foreground">Your first generation is free. We’ll show any paid plan details clearly before you choose to upgrade.</p>
        </div>
        <a href="#top" className="inline-flex h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary hover:underline">Back to top <ArrowUpRight size={16}/></a>
      </Card>
    </section>
  )
}

export function BuilderHome({ isAdmin = false }: { isAdmin?: boolean }) {
  const [workspacePrompt, setWorkspacePrompt] = useState<string | null>(null)
  const [lastPrompt, setLastPrompt] = useState('')
  useSWR('lornet-builder-home-view', recordHomeView, { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false })

  if (workspacePrompt !== null) {
    return <BuilderWorkspace initialPrompt={workspacePrompt} onBack={(prompt) => { setLastPrompt(prompt); setWorkspacePrompt(null) }} />
  }

  return (
    <main className="builder-home min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1120px] items-center justify-between px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5" aria-label="Lornet home"><LornetBrand /></a>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex" aria-label="Main navigation">
            <a href="#pricing" className="transition-colors hover:text-foreground">Pricing</a>
            {isAdmin ? <Link href="/admin" className="transition-colors hover:text-foreground">Admin panel</Link> : <Link href="/sign-in" className="transition-colors hover:text-foreground">Sign in</Link>}
          </nav>
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <details className="relative">
              <summary aria-label="Open navigation menu" className="flex size-11 list-none cursor-pointer items-center justify-center rounded-lg border border-border text-foreground [&::-webkit-details-marker]:hidden"><Menu size={19}/></summary>
              <div className="absolute right-0 top-13 z-40 flex min-w-44 flex-col gap-1 rounded-xl border border-border bg-surface p-2 shadow-lg">
                <a href="#pricing" className="rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-surface-2">Pricing</a>
                {isAdmin ? <Link href="/admin" className="rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-surface-2">Admin panel</Link> : <Link href="/sign-in" className="rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-surface-2">Sign in</Link>}
              </div>
            </details>
          </div>
          <div className="hidden items-center gap-3 md:flex"><ThemeToggle /></div>
        </div>
      </header>

      <section id="top" className="builder-hero mx-auto flex min-h-[690px] max-w-[1120px] flex-col items-start justify-center px-5 py-16 sm:px-8 lg:min-h-[calc(100svh-72px)] lg:py-20">
        <div className="w-full max-w-[820px]">
          <p className="eyebrow">A simpler way to get online</p>
          <h1 className="mt-5 text-5xl font-bold tracking-[-.055em] sm:text-6xl lg:text-[68px]">Describe it.<br/>See it. It&apos;s <span className="hero-gradient-word">live.</span></h1>
          <p className="mt-5 max-w-[820px] text-base leading-7 text-muted-foreground">Tell Lornet what you want to build. Shape it as you go, then publish when it feels right.</p>
          <div className="mt-9">
            <PromptComposer initialPrompt={lastPrompt} onGenerate={(prompt) => { setLastPrompt(prompt); setWorkspacePrompt(prompt) }} />
          </div>
        </div>
        <a href="#how-it-works" className="mt-10 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">See how it works <ArrowDown size={15}/></a>
      </section>

      <StepsSection />
      <PricingTeaser />

      <footer className="border-t border-border bg-surface px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <LornetBrand />
          <p>Start with an idea. Keep control of every edit.</p>
          <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
        </div>
      </footer>
    </main>
  )
}
