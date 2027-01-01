'use client'

import { useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { ArrowDownRight, ArrowRight, ArrowUpRight, ArrowUpRightFromSquare, Activity, Globe2, Layers3, Radio } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { NetworkChart, type ActivityPeriod } from '@/components/network-chart'
import { LornetBrand } from '@/components/lornet-brand'
import type { Project } from '@/lib/projects'

type PublicStats = { points: { time: string; visits: number; launches: number }[]; totalVisits: number; projectClicks: Record<string, number>; live: boolean }
const statsFetcher = async (url: string): Promise<PublicStats> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Network stats unavailable')
  return response.json()
}

const statusStyles: Record<string, string> = {
  Live: 'border-[#7fd1ff]/30 bg-[#7fd1ff]/10 text-[#a6e4ff]',
  Beta: 'border-amber-300/25 bg-amber-300/10 text-amber-200',
  Popular: 'border-[#8b7bff]/35 bg-[#8b7bff]/12 text-[#c9c0ff]',
}

function safeProjectUrl(value: string) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : '#projects'
  } catch { return '#projects' }
}

function visit(project: Project, eventType: 'visit' | 'launch') {
  void fetch('/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ projectId: project.id.startsWith('demo-') ? null : project.id, title: project.title, eventType }),
    keepalive: true,
  }).catch(() => undefined)
}

function moveHeroBackground(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const bounds = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - bounds.left) / bounds.width - 0.5
  const y = (event.clientY - bounds.top) / bounds.height - 0.5
  event.currentTarget.style.setProperty('--pointer-x', `${x * 26}px`)
  event.currentTarget.style.setProperty('--pointer-y', `${y * 18}px`)
}

function resetHeroBackground(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty('--pointer-x', '0px')
  event.currentTarget.style.setProperty('--pointer-y', '0px')
}

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="kpi-card rounded-2xl p-5">
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/[.04] text-[#9edcff]">{icon}</span>
      </div>
      <p className="relative z-10 mt-5 font-mono text-[10px] font-medium uppercase tracking-[.16em] text-[#8193af]">{label}</p>
      <p className="relative z-10 mt-1.5 truncate text-[26px] font-semibold tracking-[-.04em] text-[#f5f9ff]">{value}</p>
      <p className="relative z-10 mt-1 text-[11px] text-[#7e90ac]">{hint}</p>
    </div>
  )
}

export function PublicHub({ initialProjects, initialIsSignedIn, initialIsAdmin }: { initialProjects: Project[]; initialIsSignedIn: boolean; initialIsAdmin: boolean }) {
  const [projects, setProjects] = useState(initialProjects)
  const [period, setPeriod] = useState<ActivityPeriod>('24h')
  const { data: networkStats } = useSWR<PublicStats>(`/api/public-stats?period=${period}`, statsFetcher, { refreshInterval: 30000, revalidateOnFocus: true })
  const [onlineCount, setOnlineCount] = useState(0)
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    const home = { id: 'hub', title: 'Lornet Network', slug: 'lornet', description: '', url: '', category: 'Network', status: 'Live' as const, visible: true, launches: 0 }
    visit(home, 'visit')
    let supabase: ReturnType<typeof createClient>
    try { supabase = createClient() } catch { return }
    const channel = supabase.channel('lornet-network-presence', { config: { presence: { key: crypto.randomUUID() } } })
      .on('presence', { event: 'sync' }, () => {
        setOnlineCount(Object.keys(channel.presenceState()).length)
        setIsConnected(true)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') await channel.track({ online_at: new Date().toISOString(), page: 'network' })
      })
    const updates = supabase.channel('public-project-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, async () => {
        const { data } = await supabase.from('projects').select('id,title,slug,description,url,category,status,visible,launches').eq('visible', true).order('created_at')
        if (data) setProjects(data as Project[])
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel); void supabase.removeChannel(updates) }
  }, [])

  const visibleProjects = useMemo(() => projects.filter((project) => project.visible), [projects])
  const totalClicks = useMemo(() => visibleProjects.reduce((sum, project) => sum + Number(networkStats?.projectClicks?.[project.id] || 0), 0), [networkStats?.projectClicks, visibleProjects])
  const mostClicked = [...visibleProjects].sort((a, b) => Number(networkStats?.projectClicks?.[b.id] || 0) - Number(networkStats?.projectClicks?.[a.id] || 0))[0]

  return (
    <main className="lornet-home min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/[.06] bg-[#060914]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="Lornet home" className="shrink-0"><LornetBrand /></Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-8 text-[13px] font-medium text-[#a7b6ce] md:flex">
            <a className="transition-colors hover:text-[#f7f9ff]" href="#stats">Live stats</a>
            <a className="transition-colors hover:text-[#f7f9ff]" href="#projects">Projects</a>
            <a className="transition-colors hover:text-[#f7f9ff]" href="#about">About network</a>
          </nav>
          {initialIsAdmin ? (
            <Link href="/admin" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] bg-[#7fd1ff] px-4 text-[13px] font-semibold text-[#04101f] shadow-[0_0_28px_rgba(107,185,255,.3)] transition-colors hover:bg-[#a9e2ff]">Admin panel <ArrowUpRight size={14}/></Link>
          ) : initialIsSignedIn ? (
            <span className="rounded-[10px] border border-white/12 bg-white/[.04] px-3.5 py-2 text-[12px] font-medium text-[#c8d6ea]">Signed in</span>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <Link href="/sign-in" className="inline-flex h-10 items-center rounded-[10px] px-3 text-[13px] font-medium text-[#c8d6ea] transition-colors hover:text-white">Sign in</Link>
              <Link href="/sign-up" className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#7fd1ff] px-4 text-[13px] font-semibold text-[#04101f] shadow-[0_0_28px_rgba(107,185,255,.3)] transition-colors hover:bg-[#a9e2ff]">Sign up <ArrowUpRight size={14}/></Link>
            </div>
          )}
        </div>
      </header>

      <section id="top" onPointerMove={moveHeroBackground} onPointerLeave={resetHeroBackground} className="gegamo-hero border-b border-white/[.06]">
        <img src="/images/lornet-particles.png" alt="" aria-hidden="true" className="gegamo-particles" />
        <div className="relative mx-auto max-w-[1280px] px-5 pb-20 pt-20 sm:px-8 sm:pb-24 lg:pb-28 lg:pt-24">
          <div id="about" className="max-w-[720px]">
            <a href="#stats" className="inline-flex items-center gap-3 text-[13px] leading-6 text-[#bfd0e6] transition-colors hover:text-white">
              <span className="gegamo-chip">Live</span>
              <span>{isConnected ? `${onlineCount} ${onlineCount === 1 ? 'person' : 'people'} browsing the network right now` : 'A connected network of independent websites'}</span>
              <ArrowRight size={14} className="shrink-0 text-[#7fd1ff]" />
            </a>
            <h1 className="mt-8 text-[50px] font-semibold leading-[.98] tracking-[-.045em] sm:text-[76px] lg:text-[94px]">
              <span className="block text-[#f7f9ff]">Good things grow</span>
              <span className="text-gradient-cyan block">together.</span>
            </h1>
            <p className="mt-7 max-w-[500px] text-[17px] leading-8 text-[#98aac5]">Lornet builds connected websites and digital projects that make useful ideas easier to find, share, and bring to life.</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href="#projects" className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-[#7fd1ff] px-5 text-[14px] font-semibold text-[#04101f] shadow-[0_0_34px_rgba(107,185,255,.3)] transition hover:bg-[#a9e2ff]">Explore the network <ArrowDownRight size={16}/></a>
              <a href="#stats" className="inline-flex h-12 items-center gap-2 rounded-[10px] border border-white/15 px-5 text-[14px] font-medium text-[#e7f0ff] transition hover:border-white/30 hover:bg-white/[.04]">How it connects <ArrowRight size={15}/></a>
            </div>
            <div className="mt-11 flex items-center gap-4 border-t border-white/[.08] pt-6 text-[12px] text-[#8093af]">
              <span className="font-semibold text-[#dde8fb]">{visibleProjects.length} open projects</span>
              <span className="size-1 rounded-full bg-[#44546f]"/>
              <span>Built for everyone</span>
            </div>
          </div>
        </div>
      </section>

      <section id="stats" className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="section-index mb-8">
          <span className="text-[#7fd1ff]">01</span>
          <span>The live network</span>
          <span className="section-index-line"/>
          <span className="hidden sm:inline">Dashboard</span>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="panel rounded-2xl p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[12px] font-medium text-[#8ea1bd]">Network activity</p>
                <p className="mt-2 text-[32px] font-semibold tracking-[-.045em] text-[#f5f9ff]">
                  {(networkStats?.totalVisits || 0).toLocaleString()}
                  <span className="ml-1.5 text-[13px] font-medium tracking-normal text-[#8193af]">visits in {period}</span>
                </p>
              </div>
              <span className="gegamo-chip gap-1.5"><span className={`size-1.5 rounded-full ${networkStats?.live ? 'bg-[#7fd1ff] particle-dot' : 'bg-[#5f7392]'}`}/>{networkStats?.live ? 'Live' : 'Demo'}</span>
            </div>
            <div className="mt-4 flex items-center gap-5 text-[11px] text-[#8ea1bd]">
              <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#7fd1ff]"/> Network visits</span>
              <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#8b7bff]"/> Website clicks</span>
            </div>
            <div className="mt-2"><NetworkChart period={period} onPeriodChange={setPeriod} /></div>
            <div className="mt-4 flex items-center justify-between border-t border-white/[.07] pt-4 text-[11px] text-[#7f92b0]">
              <span className="flex items-center gap-2">
                <span className="relative flex size-2"><span className={`absolute size-full rounded-full bg-[#7fd1ff] opacity-50 ${isConnected ? 'animate-ping' : ''}`}/><span className="relative block size-2 rounded-full bg-[#7fd1ff]"/></span>
                {isConnected ? `${onlineCount} browsing now` : networkStats?.live ? 'Live network' : 'Waiting for live feed'}
              </span>
              <span>Last {period}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <StatCard icon={<Activity size={17}/>} label="Visits" value={(networkStats?.totalVisits || 0).toLocaleString()} hint={`Last ${period}`} />
            <StatCard icon={<Radio size={17}/>} label="Online now" value={isConnected ? String(onlineCount) : '—'} hint="Across the network" />
            <StatCard icon={<Globe2 size={17}/>} label="Open projects" value={String(visibleProjects.length)} hint="Publicly visible" />
            <StatCard icon={<Layers3 size={17}/>} label="Website clicks" value={totalClicks.toLocaleString()} hint={mostClicked ? `Top: ${mostClicked.title}` : 'No clicks yet'} />
          </div>
        </div>
      </section>

      <section id="projects" className="border-y border-white/[.06] bg-[#070d1a]">
        <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
          <div className="section-index mb-8">
            <span className="text-[#7fd1ff]">02</span>
            <span>The projects</span>
            <span className="section-index-line"/>
            <span className="hidden sm:inline">{visibleProjects.length} open</span>
          </div>
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[34px] font-semibold tracking-[-.045em] text-[#f5f9ff] sm:text-[46px]">Made to be explored.</h2>
              <p className="mt-3 max-w-[520px] text-[14px] leading-7 text-[#93a5c4]">Every project is open to everyone. Find something useful, follow an idea, or simply see what we&apos;re building.</p>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-[#8193af]"><Globe2 size={15} className="text-[#7fd1ff]"/> {visibleProjects.length} projects across the network</div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => {
              const url = safeProjectUrl(project.url)
              const isValidUrl = url.startsWith('http://') || url.startsWith('https://')
              return (
                <article key={project.id} className="project-card group flex min-h-[252px] flex-col rounded-2xl border border-white/[.08] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#7fd1ff]/40 hover:shadow-[0_22px_60px_rgba(0,0,0,.45),0_0_44px_rgba(111,190,255,.08)]">
                  <div className="relative z-10 flex items-center justify-between">
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-[.02em] ${statusStyles[project.status] || statusStyles.Live}`}>{project.status}</span>
                    <span className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/[.03] text-[#8ea1bd] transition-colors group-hover:border-[#7fd1ff]/40 group-hover:text-[#9edcff]"><ArrowUpRight size={15}/></span>
                  </div>
                  <p className="relative z-10 mt-6 font-mono text-[10px] font-medium uppercase tracking-[.16em] text-[#7fd1ff]">{project.category}</p>
                  <h3 className="relative z-10 mt-1.5 text-[21px] font-semibold tracking-[-.025em] text-[#f5f9ff]">{project.title}</h3>
                  <p className="relative z-10 mt-2 min-h-[42px] text-[13px] leading-[1.7] text-[#93a5c4]">{project.description}</p>
                  <div className="relative z-10 mt-auto flex items-center justify-between gap-3 border-t border-white/[.07] pt-4">
                    <span className="text-[11px] text-[#8193af]"><strong className="font-semibold text-[#dbe7fa]">{Number(networkStats?.projectClicks?.[project.id] || 0).toLocaleString()}</strong> clicks</span>
                    <a href={url} target={isValidUrl ? '_blank' : undefined} rel="noopener noreferrer" onClick={(event) => { if (!isValidUrl) event.preventDefault(); else visit(project, 'launch') }} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#7fd1ff]/25 bg-[#7fd1ff]/[.07] px-3.5 text-[11px] font-semibold text-[#a9e2ff] transition-colors hover:border-[#7fd1ff]/50 hover:bg-[#7fd1ff]/15 hover:text-white">Go to website <ArrowUpRightFromSquare size={13}/></a>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="section-index mb-8">
          <span className="text-[#7fd1ff]">03</span>
          <span>Join the network</span>
          <span className="section-index-line"/>
        </div>
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="max-w-[640px] text-[30px] font-semibold tracking-[-.04em] text-[#f5f9ff] sm:text-[40px]">A little more connected, <span className="text-gradient-cyan">every day.</span></h2>
            <p className="mt-3 max-w-[520px] text-[14px] leading-7 text-[#93a5c4]">Lornet brings independent websites and digital projects together in one open, evolving ecosystem.</p>
          </div>
          <Link href="/sign-in" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-[10px] bg-[#7fd1ff] px-5 text-[14px] font-semibold text-[#04101f] shadow-[0_0_34px_rgba(107,185,255,.3)] transition hover:bg-[#a9e2ff]">Sign in to Lornet <ArrowUpRight size={15}/></Link>
        </div>
      </section>

      <footer className="border-t border-white/[.06] bg-[#050810]">
        <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8">
          <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
            <div>
              <LornetBrand />
              <p className="mt-6 max-w-[280px] text-[13px] leading-6 text-[#8fa1bd]">Independent projects. Shared possibility. Built for everyone.</p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#e7f0ff]">Network</p>
              <div className="mt-4 flex flex-col gap-2.5 text-[13px] text-[#8fa1bd]">
                <a className="transition-colors hover:text-white" href="#stats">Live stats</a>
                <a className="transition-colors hover:text-white" href="#projects">Projects</a>
                <a className="transition-colors hover:text-white" href="#about">About network</a>
              </div>
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#e7f0ff]">Account</p>
              <div className="mt-4 flex flex-col gap-2.5 text-[13px] text-[#8fa1bd]">
                <Link className="transition-colors hover:text-white" href="/sign-in">Sign in</Link>
                <Link className="transition-colors hover:text-white" href="/sign-up">Sign up</Link>
                {initialIsAdmin && <Link className="transition-colors hover:text-white" href="/admin">Admin panel</Link>}
              </div>
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#e7f0ff]">Good to know</p>
              <p className="mt-4 text-[12px] leading-6 text-[#8fa1bd]">Usage analytics record visitor IP, browser/device data, and account email when signed in.</p>
            </div>
          </div>
          <div className="mt-12 flex flex-col justify-between gap-2 border-t border-white/[.06] pt-6 text-[12px] text-[#6f809a] sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} Lornet</span>
            <span>Independent projects. Shared possibility.</span>
          </div>
        </div>
      </footer>
    </main>
  )
}
