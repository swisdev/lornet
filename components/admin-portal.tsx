'use client'

import { FormEvent, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, ArrowDownRight, ArrowLeft, ArrowUpRight, BarChart3, Check, ChevronDown, CircleHelp, ExternalLink, Eye, EyeOff, Globe2, Layers3, LoaderCircle, LogOut, Menu, MoreHorizontal, Pencil, Plus, Search, Shield, ShieldCheck, Trash2, Users, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { LornetBrand } from '@/components/lornet-brand'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'

type Project = { id: string; title: string; slug: string; description: string; url: string; category: string; status: 'Live' | 'Beta' | 'Popular'; visible: boolean; launches: number; created_at?: string }
type VisitorLog = { id: string; project_id: string | null; project_title: string; event_type: string; ip_address: string | null; user_agent: string | null; device: string; created_at: string; user_id: string | null; user_email: string | null }
type AdminData = { projects: Project[]; logs: VisitorLog[]; admins: { email: string; created_at: string }[]; role: 'owner' | 'admin'; totalVisits: number }
type EmailActivity = { email: string; logs: VisitorLog[]; total: number }
type VisitorInsight = { key: string; email: string | null; ip: string; views: number; clicks: number; topWebsite: string; lastActive: string }
type WebsiteInsight = { website: string; clicks: number }
const visitorChartConfig = { clicks: { label: 'Website clicks', color: '#7fd1ff' } } satisfies ChartConfig
const fetcher = async (url: string): Promise<AdminData> => { const response = await fetch(url); if (!response.ok) throw new Error('Unable to load network data'); return response.json() }
const emailActivityFetcher = async (url: string): Promise<EmailActivity> => { const response = await fetch(url); if (!response.ok) throw new Error('Unable to load this visitor activity'); return response.json() }
const timeframes = ['7D', '30D', '90D', '1Y'] as const
const tabs = ['Overview', 'Websites & services', 'IP & usage logs', 'Admin access'] as const
type Tab = typeof tabs[number]
const chartColors = ['#7fd1ff', '#8b7bff', '#57d9a3', '#f0b35b', '#ff8b9a', '#6ea8ff']

function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }
function formatTime(value: string) { return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value)) }
function getAuthErrorMessage(error: unknown) {
  const message = (error instanceof Error ? error.message : '').toLowerCase()
  if (message.includes('invalid login credentials') || message.includes('user not found')) return 'Invalid email or password.'
  if (message.includes('email not confirmed')) return 'Please confirm your email before signing in.'
  if (message.includes('password') && (message.includes('weak') || message.includes('least'))) return 'Choose a stronger password and try again.'
  if (message.includes('rate limit') || message.includes('too many requests')) return 'Too many attempts. Please wait a moment and try again.'
  return 'Unable to complete sign-in. Please try again.'
}

export function AdminPortal() {
  const supabase = useMemo(() => {
    if (typeof window === 'undefined') return null
    try { return createClient() } catch { return null }
  }, [])
  const [authReady, setAuthReady] = useState(false)
  const [userEmail, setUserEmail] = useState('')
  const [authorized, setAuthorized] = useState(false)
  const [denied, setDenied] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [activeTab, setActiveTab] = useState<Tab>('Overview')
  const [timeframe, setTimeframe] = useState<(typeof timeframes)[number]>('7D')
  const [query, setQuery] = useState('')
  const [selectedProject, setSelectedProject] = useState('all')
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [projectForm, setProjectForm] = useState({ title: '', description: '', url: '', category: 'Website', status: 'Live' as Project['status'] })
  const [projectBusy, setProjectBusy] = useState(false)
  const [projectError, setProjectError] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminError, setAdminError] = useState('')
  const [onlineCount, setOnlineCount] = useState(0)
  const { data, error, mutate } = useSWR<AdminData>(authorized ? '/api/admin-data' : null, fetcher, { refreshInterval: 30000, revalidateOnFocus: true })
  const emailQuery = query.trim().toLowerCase()
  const isEmailQuery = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailQuery)
  const { data: emailActivity, error: emailActivityError } = useSWR<EmailActivity>(authorized && activeTab === 'IP & usage logs' && isEmailQuery ? `/api/admin-user-activity?email=${encodeURIComponent(emailQuery)}` : null, emailActivityFetcher, { refreshInterval: 30000, revalidateOnFocus: true })
  const isOwner = userEmail.toLowerCase() === 'lolfaw99@gmail.com'

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return }
    let alive = true
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!alive) return
      if (!user) { setAuthReady(true); return }
      const currentEmail = user.email || ''
      const { data: allowed } = await supabase.rpc('lornet_is_admin')
      if (!alive) return
      if (!allowed) {
        await supabase.auth.signOut()
        setDenied(true)
        setAuthReady(true)
        return
      }
      setUserEmail(currentEmail)
      setAuthorized(true)
      setAuthReady(true)
    }
    void checkUser()
    const { data: listener } = supabase.auth.onAuthStateChange(() => { void checkUser() })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [supabase])

  useEffect(() => {
    if (!authorized || !supabase) return
    const channel = supabase.channel('lornet-network-presence-admin', { config: { presence: { key: `admin-${userEmail}` } } })
      .on('presence', { event: 'sync' }, () => setOnlineCount(Object.keys(channel.presenceState()).length))
      .subscribe(async (status) => { if (status === 'SUBSCRIBED') await channel.track({ online_at: new Date().toISOString(), role: 'admin' }) })
    const changes = supabase.channel('admin-project-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => { void mutate() })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'visitor_logs' }, () => { void mutate() })
      .subscribe()
    return () => { void supabase.removeChannel(channel); void supabase.removeChannel(changes) }
  }, [authorized, supabase, userEmail, mutate])

  const filteredLogs = useMemo(() => {
    const logs = isEmailQuery ? emailActivity?.logs || [] : data?.logs || []
    const needle = query.trim().toLowerCase()
    return logs.filter((log) => {
      const matchesProject = selectedProject === 'all' || log.project_id === selectedProject
      const matchesSearch = !needle || [log.ip_address, log.project_title, log.device, log.user_agent, log.user_email].some((value) => value?.toLowerCase().includes(needle))
      return matchesProject && matchesSearch
    })
  }, [data?.logs, emailActivity?.logs, isEmailQuery, query, selectedProject])

  const projects = data?.projects || []
  const logs = data?.logs || []
  const totalLaunches = projects.reduce((sum, project) => sum + Number(project.launches || 0), 0)
  const mostUsed = [...projects].sort((a, b) => Number(b.launches) - Number(a.launches))[0]
  const chartData = useMemo(() => {
    const days = timeframe === '7D' ? 7 : timeframe === '30D' ? 30 : timeframe === '90D' ? 90 : 365
    const step = days > 30 ? Math.ceil(days / 14) : 1
    const result = []
    for (let ago = days - 1; ago >= 0; ago -= step) {
      const date = new Date(); date.setDate(date.getDate() - ago)
      const key = date.toLocaleDateString('en', { month: 'short', day: 'numeric' })
      const dayLogs = logs.filter((log) => new Date(log.created_at).toDateString() === date.toDateString())
      const visits = dayLogs.filter((log) => log.event_type === 'visit').length
      const launches = dayLogs.filter((log) => log.event_type === 'launch').length
      result.push({ date: key, visits, launches })
    }
    return result
  }, [logs, timeframe])
  const usageData = useMemo(() => projects.filter((project) => project.visible).map((project) => ({ name: project.title, value: Number(project.launches || 0) })), [projects])
  const visitorInsights = useMemo(() => {
    const visitorsByKey = new Map<string, { key: string; email: string | null; ip: string; views: number; clicks: number; lastActive: string; sites: Map<string, number> }>()
    const siteClicks = new Map<string, number>()
    for (const log of filteredLogs) {
      const ip = log.ip_address || 'Unknown'
      const key = log.user_id ? `user:${log.user_id}` : `ip:${ip}`
      const visitor = visitorsByKey.get(key) || { key, email: log.user_email, ip, views: 0, clicks: 0, lastActive: log.created_at, sites: new Map<string, number>() }
      if (!visitor.email && log.user_email) visitor.email = log.user_email
      if (log.event_type === 'visit') visitor.views += 1
      if (log.event_type === 'launch') {
        visitor.clicks += 1
        visitor.sites.set(log.project_title, (visitor.sites.get(log.project_title) || 0) + 1)
        siteClicks.set(log.project_title, (siteClicks.get(log.project_title) || 0) + 1)
      }
      if (new Date(log.created_at).getTime() > new Date(visitor.lastActive).getTime()) {
        visitor.lastActive = log.created_at
        visitor.ip = ip
      }
      visitorsByKey.set(key, visitor)
    }
    const visitors: VisitorInsight[] = [...visitorsByKey.values()].map((visitor) => ({
      key: visitor.key,
      email: visitor.email,
      ip: visitor.ip,
      views: visitor.views,
      clicks: visitor.clicks,
      lastActive: visitor.lastActive,
      topWebsite: [...visitor.sites.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '—',
    })).sort((a, b) => b.clicks - a.clicks || b.views - a.views)
    const topWebsites: WebsiteInsight[] = [...siteClicks.entries()].map(([website, clicks]) => ({ website, clicks })).sort((a, b) => b.clicks - a.clicks).slice(0, 8)
    return { visitors, topWebsites }
  }, [filteredLogs])
  const logCountLabel = isEmailQuery
    ? emailActivityError ? 'Could not load email activity.' : emailActivity ? `${emailActivity.total.toLocaleString()} events for ${emailQuery}` : `Looking up ${emailQuery}…`
    : `${filteredLogs.length.toLocaleString()} records match your filters`

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAuthError('')
    if (!supabase) { setAuthError('Authentication is currently unavailable. Please check the Supabase connection.'); return }
    setAuthBusy(true)
    const normalizedEmail = (authMode === 'signup' ? 'lolfaw99@gmail.com' : email.trim()).toLowerCase()
    try {
      if (authMode === 'signup') {
        if (normalizedEmail !== 'lolfaw99@gmail.com') throw new Error('Only the network owner can create the initial account.')
        const { error } = await supabase.auth.signUp({ email: normalizedEmail, password, options: { emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth/callback` } })
        if (error) throw error
        setAuthError('Check your email for a confirmation link, then sign in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password })
        if (error) throw error
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Invalid email or password.')
        const { data: allowed } = await supabase.rpc('lornet_is_admin')
        if (!allowed) { await supabase.auth.signOut(); setDenied(true); return }
        setUserEmail(user.email || normalizedEmail); setAuthorized(true)
      }
    } catch (cause) {
      setAuthError(getAuthErrorMessage(cause))
    } finally { setAuthBusy(false) }
  }

  async function signOut() { if (supabase) await supabase.auth.signOut(); setAuthorized(false); setUserEmail(''); setDenied(false) }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setProjectError('')
    if (!supabase) { setProjectError('Supabase is not connected.'); return }
    setProjectBusy(true)
    const slug = slugify(projectForm.title)
    try {
      const parsedUrl = new URL(projectForm.url)
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Use a secure website URL beginning with https://.')
      const values = { ...projectForm, url: parsedUrl.toString(), slug, updated_at: new Date().toISOString() }
      const { error: saveError } = editingProject
        ? await supabase.from('projects').update(values).eq('id', editingProject.id)
        : await supabase.from('projects').insert({ ...values, visible: true })
      if (saveError) throw saveError
      setShowProjectModal(false); setEditingProject(null); setProjectForm({ title: '', description: '', url: '', category: 'Website', status: 'Live' }); await mutate()
    } catch (cause) { setProjectError(cause instanceof Error ? cause.message : 'Could not save project.') }
    finally { setProjectBusy(false) }
  }

  function openAddProject() {
    setEditingProject(null)
    setProjectError('')
    setProjectForm({ title: '', description: '', url: '', category: 'Website', status: 'Live' })
    setShowProjectModal(true)
  }

  function openEditProject(project: Project) {
    setEditingProject(project)
    setProjectError('')
    setProjectForm({ title: project.title, description: project.description, url: project.url, category: project.category, status: project.status })
    setShowProjectModal(true)
  }

  function closeProjectModal() {
    setShowProjectModal(false)
    setEditingProject(null)
    setProjectError('')
  }

  async function toggleVisibility(project: Project) {
    if (!supabase) return
    const { error: updateError } = await supabase.from('projects').update({ visible: !project.visible }).eq('id', project.id)
    if (updateError) window.alert('Could not update visibility. Please try again.'); else await mutate()
  }
  async function deleteProject(project: Project) {
    if (!supabase) return
    if (!window.confirm(`Remove ${project.title} from the network?`)) return
    const { error: deleteError } = await supabase.from('projects').delete().eq('id', project.id)
    if (deleteError) window.alert('Could not remove this project. Please try again.'); else await mutate()
  }
  async function addAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAdminError('')
    if (!supabase) { setAdminError('Supabase is not connected.'); return }
    const normalized = adminEmail.trim().toLowerCase()
    if (!normalized.includes('@') || normalized === 'lolfaw99@gmail.com') { setAdminError('Enter a valid sub-admin email.'); return }
    const { error: insertError } = await supabase.from('admins').insert({ email: normalized })
    if (insertError) setAdminError(insertError.code === '23505' ? 'This email already has access.' : 'Unable to add this admin.')
    else { setAdminEmail(''); await mutate() }
  }
  async function removeAdmin(target: string) {
    if (!supabase) return
    if (!window.confirm(`Remove admin access for ${target}?`)) return
    const { error: removeError } = await supabase.from('admins').delete().eq('email', target)
    if (removeError) setAdminError('Unable to remove this admin.'); else await mutate()
  }

  if (!authReady) return <div className="flex min-h-screen items-center justify-center bg-[#060914]"><LoaderCircle className="animate-spin text-[#7fd1ff]" size={22}/><span className="sr-only">Loading admin portal</span></div>
  if (denied) return <main className="flex min-h-screen items-center justify-center bg-[#060914] px-5"><div className="w-full max-w-[430px] rounded-[24px] border border-white/10 bg-[#0b1426] p-8 text-center shadow-[0_24px_80px_#17251b0b]"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-500/10 text-[#ff9aa8]"><Shield size={22}/></span><h1 className="mt-5 text-[24px] font-semibold tracking-[-.05em]">Access denied</h1><p className="mt-2 text-[13px] leading-6 text-[#8fa1bd]">Unauthorized account. This email does not have access to the Lornet admin portal.</p><Link href="/" className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0e1a30] px-4 text-[12px] font-medium text-[#f3f7ff]">Back to Lornet <ArrowLeft size={14}/></Link></div></main>

  if (!authorized) return <main className="min-h-screen bg-[#060914] px-5 py-8"><header className="mx-auto flex max-w-[1180px] items-center justify-between"><Link href="/" aria-label="Lornet home" className="flex items-center gap-2.5"><LornetBrand /></Link><Link href="/" className="text-[12px] text-[#93a5c4] hover:text-[#f7f9ff]">Back to network</Link></header><div className="mx-auto grid max-w-[980px] items-center gap-14 py-12 md:min-h-[calc(100vh-100px)] md:grid-cols-[1fr_400px] md:py-0"><section className="hidden md:block"><div className="mb-5 flex size-12 items-center justify-center rounded-2xl border border-[#7fd1ff]/25 bg-[#7fd1ff]/10 text-[#7fd1ff]"><Activity size={22}/></div><p className="text-[11px] font-semibold uppercase tracking-[.16em] text-[#7fd1ff]">Lornet workspace</p><h1 className="mt-3 max-w-[420px] text-[46px] font-semibold leading-[1.08] tracking-[-.06em]">A clearer view of the network.</h1><p className="mt-5 max-w-[390px] text-[14px] leading-7 text-[#93a5c4]">Manage the projects, people, and activity connected across Lornet.</p><div className="mt-10 flex gap-3 text-[11px] text-[#8fa1bd]"><span className="flex items-center gap-2 rounded-full border border-white/10 bg-[#0b1426] px-3 py-2"><ShieldCheck size={14} className="text-[#7fd1ff]"/>Secure admin access</span><span className="flex items-center gap-2 rounded-full border border-white/10 bg-[#0b1426] px-3 py-2"><Globe2 size={14} className="text-[#7fd1ff]"/>Live network</span></div></section><section className="rounded-[24px] border border-white/10 bg-[#0b1426] p-7 shadow-[0_20px_70px_#17251b0b] sm:p-9"><div className="flex size-11 items-center justify-center rounded-2xl bg-[#7fd1ff]/10 text-[#a9b9d2]"><ShieldCheck size={20}/></div><h2 className="mt-6 text-[25px] font-semibold tracking-[-.05em]">{authMode === 'signin' ? 'Welcome back' : 'Create your owner account'}</h2><p className="mt-2 text-[12px] leading-5 text-[#8fa1bd]">{authMode === 'signin' ? 'Sign in with your approved Lornet admin email.' : 'Owner access is reserved for the network owner.'}</p><form onSubmit={handleAuth} className="mt-7 flex flex-col gap-4"><label className="flex flex-col gap-2 text-[11px] font-medium text-[#b9c7dc]">Email address<input type="email" required autoComplete="email" value={authMode === 'signup' ? 'lolfaw99@gmail.com' : email} readOnly={authMode === 'signup'} onChange={(event) => setEmail(event.target.value)} className="h-11 rounded-xl border border-white/10 bg-[#0b1426] px-3.5 text-[13px] text-[#f7f9ff] outline-none transition placeholder:text-[#6f83a2] focus:border-[#7fd1ff] focus:ring-4 focus:ring-emerald-500/10" placeholder="you@organization.com"/></label><label className="flex flex-col gap-2 text-[11px] font-medium text-[#b9c7dc]">Password<input type="password" required minLength={8} autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 rounded-xl border border-white/10 bg-[#0b1426] px-3.5 text-[13px] text-[#f7f9ff] outline-none transition focus:border-[#7fd1ff] focus:ring-4 focus:ring-emerald-500/10" placeholder="At least 8 characters"/></label>{authError && <p role="status" className="rounded-xl bg-white/[.04] px-3 py-2.5 text-[11px] leading-5 text-[#a9b9d2]">{authError}</p>}<button disabled={authBusy} className="mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#7fd1ff] text-[12px] font-semibold text-[#04101f] transition hover:bg-[#a9e2ff] disabled:opacity-60">{authBusy && <LoaderCircle size={15} className="animate-spin"/>}{authMode === 'signin' ? 'Sign in to workspace' : 'Create account'} <ArrowUpRight size={14}/></button></form><p className="mt-5 text-center text-[11px] text-[#8193af]">{authMode === 'signin' ? 'First time here?' : 'Already registered?'} <button onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setAuthError('') }} className="font-semibold text-[#7fd1ff] hover:text-[#9ce0ff]">{authMode === 'signin' ? 'Create owner account' : 'Sign in'}</button></p><p className="mt-6 border-t border-white/[.07] pt-5 text-center text-[10px] leading-5 text-[#7f92b0]">Email confirmation may be required before your first sign-in.</p></section></div></main>

  const navIcon = (tab: Tab) => tab === 'Overview' ? <BarChart3 size={16}/> : tab === 'Websites & services' ? <Globe2 size={16}/> : tab === 'IP & usage logs' ? <Activity size={16}/> : <Users size={16}/>
  const activeProjects = projects.filter((project) => project.visible).length

  return <main className="min-h-screen bg-[#060914] text-[#f7f9ff]"><aside className="fixed inset-y-0 left-0 z-20 hidden w-[238px] flex-col border-r border-white/10 bg-[#081120] px-4 py-5 lg:flex"><Link href="/" aria-label="Lornet home" className="flex items-center gap-2.5 px-2"><LornetBrand /></Link><div className="mt-10 px-2 text-[9px] font-semibold uppercase tracking-[.16em] text-[#7f92b0]">Workspace</div><nav className="mt-3 flex flex-col gap-1" aria-label="Admin sections">{tabs.filter((tab) => tab !== 'Admin access' || isOwner).map((tab) => <button key={tab} onClick={() => setActiveTab(tab)} className={`flex h-10 items-center gap-3 rounded-xl px-3 text-left text-[12px] font-medium transition ${activeTab === tab ? 'bg-[#7fd1ff]/12 text-[#9fe0ff]' : 'text-[#a9b9d2] hover:bg-white/[.05] hover:text-[#e6f0ff]'}`}>{navIcon(tab)}{tab}</button>)}</nav><div className="mt-auto rounded-2xl border border-white/10 bg-[#0b1426] p-3.5"><div className="flex items-center gap-2"><span className="relative flex size-2"><span className="absolute size-full animate-ping rounded-full bg-[#7fd1ff] opacity-50"/><span className="relative size-2 rounded-full bg-[#7fd1ff]/100"/></span><span className="text-[11px] font-semibold text-[#d5e3f8]">Network live</span></div><p className="mt-2 text-[10px] leading-4 text-[#7f92b0]">{onlineCount} active {onlineCount === 1 ? 'session' : 'sessions'} on this channel</p></div><div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-4"><span className="flex size-8 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-[#c6d5ea]">{userEmail.slice(0,1).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-[10px] font-semibold text-[#d5e3f8]">{userEmail}</p><p className="text-[9px] capitalize text-[#8193af]">{isOwner ? 'Owner' : 'Admin'}</p></div><button aria-label="Sign out" onClick={signOut} className="text-[#8fa1bd] hover:text-[#f7f9ff]"><LogOut size={15}/></button></div></aside>

    <div className="lg:pl-[238px]"><header className="sticky top-0 z-10 flex h-[66px] items-center justify-between border-b border-white/10 bg-[#060914]/90 px-5 backdrop-blur-xl sm:px-8"><div className="flex items-center gap-3"><Link href="/" aria-label="Lornet home" className="lg:hidden"><LornetBrand compact markClassName="size-8 rounded-lg" /></Link><div className="hidden text-[11px] text-[#8193af] sm:block">Workspace <span className="mx-1.5">/</span> <strong className="font-semibold text-[#dce7fa]">{activeTab}</strong></div><span className="text-[11px] font-semibold text-[#dce7fa] sm:hidden">{activeTab}</span></div><div className="flex items-center gap-3"><span className="hidden items-center gap-1.5 rounded-full bg-[#7fd1ff]/10 px-2.5 py-1.5 text-[10px] font-medium text-[#7fd1ff] sm:inline-flex"><span className="size-1.5 rounded-full bg-[#7fd1ff]/100"/>{onlineCount} live</span><button className="flex size-8 items-center justify-center rounded-lg text-[#93a5c4] hover:bg-[#0b1426]/[.06]" aria-label="Help"><CircleHelp size={17}/></button><span className="flex size-8 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-[#c6d5ea]">{userEmail.slice(0,1).toUpperCase()}</span></div></header>

    <div className="mx-auto max-w-[1320px] px-5 py-7 sm:px-8 sm:py-9"><div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#7fd1ff]">Lornet network</p><h1 className="mt-2 text-[27px] font-semibold tracking-[-.055em] sm:text-[32px]">{activeTab === 'Overview' ? 'Network overview' : activeTab}</h1><p className="mt-1.5 text-[12px] text-[#8fa1bd]">A live view of the projects and people moving across your network.</p></div><div className="flex items-center gap-2"><span className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0b1426] px-3 py-2 text-[10px] text-[#a9b9d2] sm:inline-flex"><span className="size-1.5 animate-pulse rounded-full bg-[#7fd1ff]/100"/> Updated just now</span>{activeTab === 'Websites & services' && <button onClick={openAddProject} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#7fd1ff] px-3.5 text-[11px] font-semibold text-[#04101f] transition hover:bg-[#a9e2ff]"><Plus size={15}/> Add website</button>}</div></div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-[12px] text-[#f6c177]">Could not load network data. Please refresh or try again.</div>}
      {!data && !error && <div className="flex min-h-[300px] items-center justify-center text-[12px] text-[#93a5c4]"><LoaderCircle size={17} className="mr-2 animate-spin"/>Loading network data</div>}
      {data && activeTab === 'Overview' && <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Live users right now" value={String(onlineCount)} hint="Across network" trend="LIVE" icon={<Users size={16}/>} live />
          <KpiCard label="Total network visits" value={Number(data.totalVisits).toLocaleString()} hint="Recorded visits and clicks" trend="LOG" icon={<Activity size={16}/>} />
          <KpiCard label="Active projects" value={String(activeProjects).padStart(2, '0')} hint={`${projects.length - activeProjects} hidden from public`} trend="LIVE" icon={<Globe2 size={16}/>} />
          <KpiCard label="Most clicked website" value={mostUsed?.title || '—'} hint={`${Number(mostUsed?.launches || 0).toLocaleString()} clicks`} trend="TOP" icon={<Layers3 size={16}/>} compact />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-[1.65fr_1fr]">
          <section className="rounded-2xl border border-white/10 bg-[#0b1426] p-5 shadow-[0_2px_8px_#15201605] sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-[14px] font-semibold tracking-[-.02em]">Network traffic</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">Visits and website clicks over time</p></div><div className="flex rounded-lg bg-white/[.05] p-1" role="group" aria-label="Timeframe">{timeframes.map((range) => <button key={range} onClick={() => setTimeframe(range)} className={`rounded-md px-2.5 py-1.5 text-[9px] font-semibold transition ${timeframe === range ? 'bg-[#0b1426] text-[#e6f0ff] shadow-sm' : 'text-[#8193af] hover:text-[#dce7fa]'}`}>{range}</button>)}</div></div><div className="mt-4 flex items-center gap-4 text-[10px] text-[#8193af]"><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#7fd1ff]"/>Network visits</span><span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#8b7bff]"/>Website clicks</span></div><div className="mt-3 h-[250px] w-full"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 6, left: -23, bottom: 0 }}><defs><linearGradient id="adminVisits" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7fd1ff" stopOpacity={.2}/><stop offset="100%" stopColor="#7fd1ff" stopOpacity={0}/></linearGradient><linearGradient id="adminLaunch" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b7bff" stopOpacity={.16}/><stop offset="100%" stopColor="#8b7bff" stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} stroke="rgba(126, 168, 255, 0.12)" strokeDasharray="3 5"/><XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fill: '#8193af', fontSize: 9 }}/><YAxis tickLine={false} axisLine={false} tick={{ fill: '#8193af', fontSize: 9 }}/><Tooltip contentStyle={{ border: '1px solid rgba(126, 168, 255, 0.25)', backgroundColor: '#0b1426', color: '#e9f2ff', borderRadius: 12, boxShadow: '0 8px 30px rgba(0,0,0,.5)', fontSize: 11 }}/><Area type="monotone" dataKey="visits" stroke="#7fd1ff" strokeWidth={2} fill="url(#adminVisits)"/><Area type="monotone" dataKey="launches" stroke="#8b7bff" strokeWidth={1.5} fill="url(#adminLaunch)"/></AreaChart></ResponsiveContainer></div></section>
          <section className="rounded-2xl border border-white/10 bg-[#0b1426] p-5 shadow-[0_2px_8px_#15201605] sm:p-6"><div><h2 className="text-[14px] font-semibold tracking-[-.02em]">Usage by project</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">Share of recorded website clicks</p></div><div className="relative mt-2 h-[218px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={usageData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">{usageData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]}/>)}</Pie><Tooltip contentStyle={{ border: '1px solid rgba(126, 168, 255, 0.25)', backgroundColor: '#0b1426', color: '#e9f2ff', borderRadius: 12, fontSize: 11 }}/></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-[25px] font-semibold tracking-[-.06em]">{totalLaunches.toLocaleString()}</span><span className="text-[9px] text-[#8193af]">total clicks</span></div></div><div className="flex flex-col gap-2.5">{usageData.slice(0, 5).map((entry, index) => <button key={entry.name} onClick={() => { setSelectedProject(projects.find((project) => project.title === entry.name)?.id || 'all'); setActiveTab('IP & usage logs') }} className="flex items-center gap-2.5 text-left"><span className="size-2 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }}/><span className="flex-1 truncate text-[10px] text-[#a9b9d2]">{entry.name}</span><span className="text-[10px] font-semibold text-[#dce7fa]">{entry.value.toLocaleString()}</span></button>)}</div></section>
        </div>
        <div className="mt-4 rounded-2xl border border-white/10 bg-[#0b1426] p-5 shadow-[0_2px_8px_#15201605] sm:p-6"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-[14px] font-semibold tracking-[-.02em]">Recent network activity</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">Latest visits and website clicks</p></div><button onClick={() => setActiveTab('IP & usage logs')} className="text-[10px] font-semibold text-[#7fd1ff] hover:text-[#9ce0ff]">View all <ArrowUpRight size={12} className="ml-1 inline"/></button></div><LogsTable logs={logs.slice(0, 5)} compact/></div>
      </>}

      {data && activeTab === 'Websites & services' && <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1426] shadow-[0_2px_8px_#15201605]"><div className="flex flex-col justify-between gap-3 border-b border-white/[.07] p-4 sm:flex-row sm:items-center sm:p-5"><div><h2 className="text-[13px] font-semibold">Websites & services</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">Add, update, and manage public projects in the network.</p></div><span className="rounded-lg bg-white/[.05] px-2.5 py-1.5 text-[10px] text-[#a9b9d2]">{projects.length} total</span></div><div className="overflow-x-auto"><table className="w-full min-w-[740px] text-left"><thead><tr className="border-b border-white/[.06] text-[9px] font-semibold uppercase tracking-[.1em] text-[#7f92b0]"><th className="px-5 py-3">Project</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Website clicks</th><th className="px-4 py-3">Visibility</th><th className="px-4 py-3 text-right">Manage</th></tr></thead><tbody>{projects.map((project) => <tr key={project.id} className="border-b border-white/[.06] last:border-0"><td className="px-5 py-3.5"><div className="text-[11px] font-semibold text-[#eef4ff]">{project.title}</div><a href={project.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex max-w-[260px] items-center gap-1 truncate text-[9px] text-[#7f92b0] hover:text-[#7fd1ff]">{project.url}<ExternalLink size={10}/></a></td><td className="px-4 py-3.5 text-[10px] text-[#8fa1bd]">{project.category}</td><td className="px-4 py-3.5"><span className="rounded-md bg-white/[.06] px-2 py-1 text-[9px] font-medium text-[#b9c7dc]">{project.status}</span></td><td className="px-4 py-3.5 text-[10px] font-medium text-[#c6d5ea]">{Number(project.launches).toLocaleString()}</td><td className="px-4 py-3.5"><button onClick={() => void toggleVisibility(project)} aria-label={`${project.visible ? 'Hide' : 'Show'} ${project.title}`} className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[9px] font-semibold ${project.visible ? 'bg-[#7fd1ff]/10 text-[#7fd1ff]' : 'bg-white/[.04] text-[#8fa1bd]'}`}>{project.visible ? <Eye size={12}/> : <EyeOff size={12}/>} {project.visible ? 'Visible' : 'Hidden'}</button></td><td className="px-4 py-3.5 text-right"><div className="inline-flex items-center gap-1"><button onClick={() => openEditProject(project)} aria-label={`Edit ${project.title}`} className="inline-flex size-8 items-center justify-center rounded-lg text-[#93a5c4] transition hover:bg-[#7fd1ff]/10 hover:text-[#7fd1ff]"><Pencil size={14}/></button><button onClick={() => void deleteProject(project)} aria-label={`Delete ${project.title}`} className="inline-flex size-8 items-center justify-center rounded-lg text-[#7f92b0] transition hover:bg-rose-500/100/10 hover:text-[#ff9aa8]"><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div></section>}

      {data && activeTab === 'IP & usage logs' && <div className="space-y-4"><VisitorInsightsPanel visitors={visitorInsights.visitors} websites={visitorInsights.topWebsites} activityCount={filteredLogs.length}/><section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1426] shadow-[0_2px_8px_#15201605]"><div className="flex flex-col justify-between gap-3 border-b border-white/[.07] p-4 sm:flex-row sm:items-center sm:p-5"><div><h2 className="text-[13px] font-semibold">Visitor IP & usage logs</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">{logCountLabel}</p></div><div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7f92b0]"/><input aria-label="Search logs" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search email, IP, website" className="h-9 w-full rounded-lg border border-white/10 bg-[#081120] pl-8 pr-3 text-[10px] outline-none focus:border-[#7fd1ff] sm:w-[205px]"/></label><label className="sr-only" htmlFor="project-filter">Filter by project</label><select id="project-filter" value={selectedProject} onChange={(event) => setSelectedProject(event.target.value)} className="h-9 rounded-lg border border-white/10 bg-[#081120] px-3 text-[10px] text-[#a9b9d2] outline-none focus:border-[#7fd1ff]"><option value="all">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select></div></div><LogsTable logs={filteredLogs}/></section></div>}

      {data && activeTab === 'Admin access' && isOwner && <section className="grid gap-4 xl:grid-cols-[.88fr_1.12fr]"><div className="rounded-2xl border border-white/10 bg-[#0b1426] p-5 shadow-[0_2px_8px_#15201605] sm:p-6"><div className="flex size-10 items-center justify-center rounded-xl bg-[#7fd1ff]/10 text-[#7fd1ff]"><Users size={18}/></div><h2 className="mt-4 text-[15px] font-semibold">Add a sub-admin</h2><p className="mt-1.5 text-[11px] leading-5 text-[#8fa1bd]">Give a team member access to project management and network analytics. Only the owner can manage this list.</p><form onSubmit={addAdmin} className="mt-5 flex flex-col gap-3"><label className="flex flex-col gap-2 text-[10px] font-medium text-[#b9c7dc]">Admin email<input type="email" required value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} placeholder="teammate@organization.com" className="h-10 rounded-xl border border-white/10 px-3 text-[11px] outline-none focus:border-[#7fd1ff]"/></label>{adminError && <p role="alert" className="text-[10px] text-[#ff9aa8]">{adminError}</p>}<button className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#7fd1ff] text-[11px] font-semibold text-[#04101f] transition hover:bg-[#a9e2ff]"><Plus size={14}/> Add admin access</button></form><div className="mt-5 flex items-start gap-2 rounded-xl bg-white/[.04] p-3 text-[9px] leading-5 text-[#93a5c4]"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#7fd1ff]"/> Sub-admin permissions are restricted by database policies. They cannot change team access.</div></div><div className="rounded-2xl border border-white/10 bg-[#0b1426] shadow-[0_2px_8px_#15201605]"><div className="border-b border-white/[.07] p-5"><h2 className="text-[13px] font-semibold">Team access</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">{(data.admins?.length || 0) + 1} approved accounts</p></div><div className="divide-y divide-white/[.06]"><div className="flex items-center gap-3 px-5 py-4"><span className="flex size-9 items-center justify-center rounded-full bg-[#7fd1ff]/10 text-[10px] font-bold text-[#7fd1ff]">L</span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold text-[#eef4ff]">lolfaw99@gmail.com</p><p className="mt-0.5 text-[9px] text-[#7f92b0]">Owner · Full access</p></div><span className="rounded-md bg-[#7fd1ff]/10 px-2 py-1 text-[9px] font-semibold text-[#7fd1ff]">Owner</span></div>{data.admins?.map((admin) => <div key={admin.email} className="flex items-center gap-3 px-5 py-4"><span className="flex size-9 items-center justify-center rounded-full bg-white/[.06] text-[10px] font-bold uppercase text-[#a9b9d2]">{admin.email.slice(0,1)}</span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold text-[#eef4ff]">{admin.email}</p><p className="mt-0.5 text-[9px] text-[#7f92b0]">Sub-admin · Analytics and project management</p></div><span className="rounded-md bg-white/[.04] px-2 py-1 text-[9px] font-semibold text-[#a9b9d2]">Admin</span><button onClick={() => void removeAdmin(admin.email)} aria-label={`Remove ${admin.email}`} className="flex size-8 items-center justify-center rounded-lg text-[#7f92b0] hover:bg-rose-500/100/10 hover:text-[#ff9aa8]"><Trash2 size={13}/></button></div>)}</div></div></section>}
    </div></div>

    {showProjectModal && <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050c]/70 p-4 backdrop-blur-[3px]" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowProjectModal(false) }}><section role="dialog" aria-modal="true" aria-labelledby="project-modal-title" className="w-full max-w-[470px] rounded-[22px] border border-white/10 bg-[#0b1426] p-6 shadow-[0_24px_80px_#0b20102b]"><div className="flex items-start justify-between"><div><h2 id="project-modal-title" className="text-[18px] font-semibold tracking-[-.04em]">{editingProject ? 'Edit website' : 'Add a website'}</h2><p className="mt-1 text-[11px] text-[#8fa1bd]">{editingProject ? 'Update this project in the Lornet network.' : 'Add a project to the Lornet network.'}</p></div><button onClick={closeProjectModal} aria-label="Close dialog" className="flex size-8 items-center justify-center rounded-lg text-[#8fa1bd] hover:bg-white/[.05]"><X size={16}/></button></div><form onSubmit={saveProject} className="mt-5 flex flex-col gap-3.5"><label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#b9c7dc]">Title<input required maxLength={100} value={projectForm.title} onChange={(event) => setProjectForm({ ...projectForm, title: event.target.value })} className="h-10 rounded-lg border border-white/10 px-3 text-[11px] outline-none focus:border-[#7fd1ff]" placeholder="Project name"/></label><label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#b9c7dc]">Description<textarea required maxLength={500} value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} className="min-h-[76px] resize-y rounded-lg border border-white/10 px-3 py-2.5 text-[11px] outline-none focus:border-[#7fd1ff]" placeholder="What is this project about?"/></label><label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#b9c7dc]">Project URL<input required type="url" value={projectForm.url} onChange={(event) => setProjectForm({ ...projectForm, url: event.target.value })} className="h-10 rounded-lg border border-white/10 px-3 text-[11px] outline-none focus:border-[#7fd1ff]" placeholder="https://example.org"/></label><div className="grid grid-cols-2 gap-3"><label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#b9c7dc]">Category<input required maxLength={50} value={projectForm.category} onChange={(event) => setProjectForm({ ...projectForm, category: event.target.value })} className="h-10 rounded-lg border border-white/10 px-3 text-[11px] outline-none focus:border-[#7fd1ff]" placeholder="Website"/></label><label className="flex flex-col gap-1.5 text-[10px] font-medium text-[#b9c7dc]">Status<select value={projectForm.status} onChange={(event) => setProjectForm({ ...projectForm, status: event.target.value as Project['status'] })} className="h-10 rounded-lg border border-white/10 bg-[#0b1426] px-3 text-[11px] outline-none focus:border-[#7fd1ff]"><option>Live</option><option>Beta</option><option>Popular</option></select></label></div>{projectError && <p role="alert" className="text-[10px] text-[#ff9aa8]">{projectError}</p>}<div className="mt-1 flex justify-end gap-2"><button type="button" onClick={closeProjectModal} className="h-10 rounded-lg border border-white/10 px-4 text-[10px] font-semibold text-[#a9b9d2]">Cancel</button><button disabled={projectBusy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#7fd1ff] px-4 text-[10px] font-semibold text-[#04101f] disabled:opacity-60">{projectBusy && <LoaderCircle size={13} className="animate-spin"/>}{editingProject ? 'Save changes' : 'Add website'}</button></div></form></section></div>}
  </main>
}

function KpiCard({ label, value, hint, trend, icon, live, compact }: { label: string; value: string; hint: string; trend: string; icon: React.ReactNode; live?: boolean; compact?: boolean }) {
  return <section className="rounded-2xl border border-white/10 bg-[#0b1426] p-4 shadow-[0_2px_8px_#15201605] sm:p-5"><div className="flex items-center justify-between"><span className="flex size-8 items-center justify-center rounded-lg bg-white/[.05] text-[#93a5c4]">{icon}</span><span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[8px] font-semibold ${live ? 'bg-[#7fd1ff]/10 text-[#7fd1ff]' : 'bg-white/[.05] text-[#93a5c4]'}`}>{live && <span className="size-1.5 animate-pulse rounded-full bg-[#7fd1ff]/100"/>}{trend !== 'LIVE' && trend !== 'TOP' && <ArrowUpRight size={10}/>} {trend}</span></div><p className="mt-4 text-[10px] font-medium text-[#a9b9d2]">{label}</p><p className={`mt-1 truncate font-semibold tracking-[-.05em] text-[#f5f9ff] ${compact ? 'text-[19px]' : 'text-[27px]'}`}>{value}</p><p className="mt-1 text-[9px] text-[#7f92b0]">{hint}</p></section>
}

function LogsTable({ logs, compact = false }: { logs: VisitorLog[]; compact?: boolean }) {
  const counts = useMemo(() => logs.reduce<Record<string, number>>((result, log) => { const key = log.user_id ? `user:${log.user_id}` : `ip:${log.ip_address || 'Unknown'}`; result[key] = (result[key] || 0) + 1; return result }, {}), [logs])
  if (!logs.length) return <div className="px-5 py-12 text-center"><div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-white/[.05] text-[#8fa1bd]"><Activity size={17}/></div><p className="mt-3 text-[11px] font-medium text-[#c2d1e6]">No activity found</p><p className="mt-1 text-[10px] text-[#7f92b0]">New visitor events will appear here as they happen.</p></div>
  return <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead><tr className="border-b border-white/[.06] text-[9px] font-semibold uppercase tracking-[.1em] text-[#7f92b0]"><th className="px-5 py-3">Account email</th><th className="px-4 py-3">IP address</th><th className="px-4 py-3">Service / website</th><th className="px-4 py-3">Total uses</th><th className="px-4 py-3">Device</th><th className="px-4 py-3">Last active</th></tr></thead><tbody>{logs.slice(0, compact ? 5 : undefined).map((log) => <tr key={log.id} className="border-b border-white/[.06] last:border-0"><td className="px-5 py-3.5 text-[10px] text-[#c6d5ea]">{log.user_email || '—'}</td><td className="px-4 py-3.5 font-mono text-[10px] text-[#c6d5ea]">{log.ip_address || '—'}</td><td className="px-4 py-3.5"><div className="text-[10px] font-medium text-[#c6d5ea]">{log.project_title}</div><div className="mt-0.5 text-[9px] capitalize text-[#7f92b0]">{log.event_type}</div></td><td className="px-4 py-3.5 text-[10px] font-semibold text-[#dce7fa]">{counts[log.user_id ? `user:${log.user_id}` : `ip:${log.ip_address || 'Unknown'}`] || 1}</td><td className="px-4 py-3.5 text-[10px] text-[#8fa1bd]">{log.device}</td><td className="px-4 py-3.5 text-[10px] text-[#8193af]">{formatTime(log.created_at)}</td></tr>)}</tbody></table></div>
}

function VisitorInsightsPanel({ visitors, websites, activityCount }: { visitors: VisitorInsight[]; websites: WebsiteInsight[]; activityCount: number }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0b1426] p-5 shadow-[0_2px_8px_#15201605] sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-[14px] font-semibold tracking-[-.02em]">Visitor activity summary</h2><p className="mt-1 text-[10px] text-[#8fa1bd]">Signed-in accounts are grouped by email; anonymous activity is grouped by IP.</p></div>
        <span className="rounded-lg bg-white/[.05] px-2.5 py-1.5 text-[9px] text-[#a9b9d2]">{visitors.length} visitors · {activityCount} recent events</span>
      </div>
      <div className="grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
        <section className="rounded-xl border border-white/[.07] p-4" aria-label="Most clicked websites chart">
          <h3 className="text-[11px] font-semibold text-[#dce7fa]">Most-clicked websites</h3>
          <p className="mt-1 text-[9px] text-[#8fa1bd]">Website link clicks in the current activity records</p>
          {websites.length ? <ChartContainer config={visitorChartConfig} className="mt-3 h-[230px] w-full">
            <BarChart accessibilityLayer data={websites} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke="rgba(126, 168, 255, 0.12)" strokeDasharray="3 5" />
              <XAxis dataKey="website" tickLine={false} axisLine={false} tick={{ fill: '#8193af', fontSize: 9 }} tickFormatter={(value) => String(value).length > 13 ? `${String(value).slice(0, 12)}…` : value} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#8193af', fontSize: 9 }} allowDecimals={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey="clicks" name="Website clicks" fill="var(--color-clicks)" radius={[5, 5, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ChartContainer> : <div className="flex h-[230px] items-center justify-center px-6 text-center text-[10px] text-[#8fa1bd]">No website clicks in the current activity records yet.</div>}
        </section>
        <section className="overflow-hidden rounded-xl border border-white/[.07]" aria-label="Visitor activity summarized by IP address">
          <div className="border-b border-white/[.07] px-4 py-3"><h3 className="text-[11px] font-semibold text-[#dce7fa]">IP activity summary</h3><p className="mt-1 text-[9px] text-[#8fa1bd]">Visits count views of the Lornet directory; clicks show the most-clicked destination.</p></div>
          {visitors.length ? <div className="max-h-[270px] overflow-auto"><table className="w-full min-w-[600px] text-left"><thead className="sticky top-0 bg-[#0b1426]"><tr className="border-b border-white/[.06] text-[8px] font-semibold uppercase tracking-[.09em] text-[#7f92b0]"><th className="px-3 py-2.5">Account email</th><th className="px-3 py-2.5">IP address</th><th className="px-3 py-2.5">Views</th><th className="px-3 py-2.5">Clicks</th><th className="px-3 py-2.5">Most-clicked website</th><th className="px-3 py-2.5">Last active</th></tr></thead><tbody>{visitors.map((visitor) => <tr key={visitor.key} className="border-b border-white/[.06] last:border-0"><td className="max-w-[180px] truncate px-3 py-3 text-[9px] text-[#c6d5ea]" title={visitor.email || 'Not signed in'}>{visitor.email || 'Not signed in'}</td><td className="px-3 py-3 font-mono text-[9px] text-[#c6d5ea]">{visitor.ip}</td><td className="px-3 py-3 text-[9px] text-[#c2d1e6]">{visitor.views.toLocaleString()}</td><td className="px-3 py-3 text-[9px] font-semibold text-[#dce7fa]">{visitor.clicks.toLocaleString()}</td><td className="max-w-[180px] truncate px-3 py-3 text-[9px] text-[#c2d1e6]" title={visitor.topWebsite}>{visitor.topWebsite}</td><td className="px-3 py-3 text-[9px] text-[#8fa1bd]">{formatTime(visitor.lastActive)}</td></tr>)}</tbody></table></div> : <p className="px-4 py-8 text-center text-[10px] text-[#8fa1bd]">Visitor summaries will appear when activity is recorded.</p>}
          <p className="border-t border-white/[.07] px-4 py-2.5 text-[9px] leading-4 text-[#8fa1bd]">IP addresses can represent shared networks or change over time, so they are not guaranteed to identify one person.</p>
        </section>
      </div>
    </section>
  )
}
