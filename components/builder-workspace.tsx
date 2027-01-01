'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, History, Monitor, Redo2, Send, Smartphone, Tablet, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { LornetBrand } from '@/components/lornet-brand'
import { ThemeToggle } from '@/components/theme-toggle'

const editableKeys = new Set(['siteName', 'heroTitle', 'heroCopy', 'heroButton', 'aboutTitle', 'aboutCopy'])
const buildStatuses = ['Understanding your idea', 'Choosing colors and type', 'Laying out the first page', 'Sample preview ready']
type EditableKey = 'siteName' | 'heroTitle' | 'heroCopy' | 'heroButton' | 'aboutTitle' | 'aboutCopy'
type DraftMessage = { role: 'you' | 'lornet'; text: string }
type WebsiteDraft = {
  prompt: string
  siteName: string
  theme: 'light' | 'dark'
  heroTitle: string
  heroCopy: string
  heroButton: string
  aboutTitle: string
  aboutCopy: string
  showContact: boolean
}

function createSampleDraft(prompt: string): WebsiteDraft {
  const normalized = prompt.toLowerCase()
  const firstWords = prompt.trim().split(/\s+/).slice(0, 5).join(' ')
  const siteName = firstWords.replace(/[.!?]+$/, '') || 'Your new website'
  if (/bakery|cafe|coffee|cake/.test(normalized)) {
    return { prompt, siteName, theme: /dark|night|black/.test(normalized) ? 'dark' : 'light', heroTitle: 'Fresh from the oven.', heroCopy: 'A welcoming first look for your bakery, with the details visitors need close at hand.', heroButton: 'Explore the menu', aboutTitle: 'A little about our bakery', aboutCopy: 'Share what you make, what inspires you, and what people can look forward to when they visit.', showContact: false }
  }
  if (/photo|photographer|portfolio|artist/.test(normalized)) {
    return { prompt, siteName, theme: /dark|night|black/.test(normalized) ? 'dark' : 'light', heroTitle: 'A portfolio that feels like you.', heroCopy: 'Bring your best work together in a clear, thoughtful space that is easy to explore.', heroButton: 'View selected work', aboutTitle: 'The person behind the work', aboutCopy: 'Introduce your perspective, the way you work, and the projects you would like to take on.', showContact: false }
  }
  if (/yoga|wellness|studio|class/.test(normalized)) {
    return { prompt, siteName, theme: /dark|night|black/.test(normalized) ? 'dark' : 'light', heroTitle: 'Make room to feel good.', heroCopy: 'A calm starting point for your classes, your approach, and the people you welcome.', heroButton: 'See class options', aboutTitle: 'A practice built around you', aboutCopy: 'Explain what to expect, who your sessions are for, and how someone can get started.', showContact: false }
  }
  return { prompt, siteName, theme: /dark|night|black/.test(normalized) ? 'dark' : 'light', heroTitle: 'A clear place for your next idea.', heroCopy: `A sample layout inspired by your idea: “${prompt.trim()}”.`, heroButton: 'Get started', aboutTitle: 'A little about this project', aboutCopy: 'Add a short introduction, explain what you offer, and give visitors a clear next step.', showContact: false }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character)
}

function renderPreviewDocument(site: WebsiteDraft) {
  const palette = site.theme === 'dark'
    ? { bg: '#10161c', surface: '#171f27', text: '#f4f6f8', muted: '#b6c0c9', accent: '#9b9bff', border: '#2a3440' }
    : { bg: '#fafaf8', surface: '#ffffff', text: '#16181d', muted: '#6b7280', accent: '#5b5bf0', border: '#e6e4df' }
  const features = [
    ['A clear first impression', 'Help people quickly understand what this place is about.'],
    ['Room for the details', 'Share the services, ideas, or work that matter most.'],
    ['An easy next step', 'Make it simple for visitors to know where to go next.'],
  ]
  const sectionMarkup = `
    <header class="site-nav" data-reveal><a href="#top" class="brand" data-edit-key="siteName">${escapeHtml(site.siteName)}</a><nav><a href="#about">About</a><a href="#contact">Contact</a></nav></header>
    <section id="top" class="hero" data-reveal><p class="eyebrow">A sample draft</p><h1 data-edit-key="heroTitle">${escapeHtml(site.heroTitle)}</h1><p class="hero-copy" data-edit-key="heroCopy">${escapeHtml(site.heroCopy)}</p><a class="cta" href="#contact" data-edit-key="heroButton">${escapeHtml(site.heroButton)}</a></section>
    <section class="features" data-reveal><p class="eyebrow">Made to fit</p><h2>A few ways to make it yours.</h2><div class="feature-grid">${features.map(([title, copy]) => `<article class="feature"><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div></section>
    <section id="about" class="about" data-reveal><div><p class="eyebrow">Your story</p><h2 data-edit-key="aboutTitle">${escapeHtml(site.aboutTitle)}</h2></div><p data-edit-key="aboutCopy">${escapeHtml(site.aboutCopy)}</p></section>
    ${site.showContact ? `<section id="contact" class="contact" data-reveal><p class="eyebrow">Say hello</p><h2>Let’s talk about what you need.</h2><p>Share the best way to reach you.</p><a class="cta" href="#top">Contact details</a></section>` : ''}
    <footer id="contact" class="site-footer" data-reveal><span>${escapeHtml(site.siteName)}</span><a href="#top">Back to top ↑</a></footer>
  `
  const script = `(()=>{const fields=new Set(['siteName','heroTitle','heroCopy','heroButton','aboutTitle','aboutCopy']);document.querySelectorAll('[data-reveal]').forEach((section,index)=>setTimeout(()=>section.classList.add('is-ready'),180+index*220));document.addEventListener('click',(event)=>{const target=event.target.closest('[data-edit-key]');if(!target)return;const key=target.getAttribute('data-edit-key');if(!fields.has(key))return;event.preventDefault();window.parent.postMessage({type:'lornet-inline-edit',key,text:target.textContent||''},'*')})})();`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(site.siteName)} · Sample preview</title><style>
    :root{color-scheme:${site.theme};--bg:${palette.bg};--surface:${palette.surface};--text:${palette.text};--muted:${palette.muted};--accent:${palette.accent};--border:${palette.border}
    }*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.6 Inter,system-ui,sans-serif}a{color:inherit;text-decoration:none}.site-nav{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--border);padding:18px clamp(20px,6vw,72px)}.brand{font-weight:700;letter-spacing:-.04em}.site-nav nav{display:flex;gap:22px;color:var(--muted);font-size:13px}.hero{padding:clamp(64px,10vw,112px) clamp(22px,9vw,120px) 80px}.eyebrow{margin:0 0 14px;color:var(--accent);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}.hero h1{max-width:720px;margin:0;font-size:clamp(42px,7vw,76px);line-height:1.03;letter-spacing:-.06em}.hero-copy{max-width:560px;margin:24px 0;color:var(--muted);font-size:18px}.cta{display:inline-flex;align-items:center;min-height:44px;margin-top:12px;border-radius:10px;background:var(--accent);padding:0 18px;color:#fff;font-size:13px;font-weight:700}.features{padding:64px clamp(22px,9vw,120px);background:var(--surface)}.features h2,.about h2,.contact h2{margin:0;font-size:clamp(28px,4vw,42px);line-height:1.1;letter-spacing:-.045em}.feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:28px}.feature{border:1px solid var(--border);border-radius:14px;padding:20px}.feature h3{margin:0;font-size:16px}.feature p,.about>p,.contact>p:not(.eyebrow){color:var(--muted)}.about{display:grid;grid-template-columns:1fr 1fr;gap:36px;padding:72px clamp(22px,9vw,120px)}.contact{padding:72px clamp(22px,9vw,120px);background:var(--surface)}.site-footer{display:flex;justify-content:space-between;border-top:1px solid var(--border);padding:24px clamp(22px,6vw,72px);color:var(--muted);font-size:12px}.site-footer span{color:var(--text);font-weight:700}.sample-note{position:fixed;right:16px;bottom:16px;border:1px solid var(--border);border-radius:999px;background:var(--surface);padding:7px 11px;color:var(--muted);font-size:10px}.reveal{opacity:0;transform:translateY(12px);transition:opacity .4s ease,transform .4s ease}.reveal.is-ready{opacity:1;transform:translateY(0)}[data-edit-key]{cursor:text;transition:outline-color .15s ease}[data-edit-key]:hover{outline:2px solid color-mix(in srgb,var(--accent) 45%,transparent);outline-offset:4px;border-radius:4px}@media(max-width:640px){.site-nav nav{gap:12px}.hero{padding-top:58px}.feature-grid,.about{grid-template-columns:1fr}.features,.about,.contact{padding-top:52px;padding-bottom:52px}}
  </style></head><body>${sectionMarkup}<div class="sample-note">Sample preview · edit any highlighted text</div><script>${script}</script></body></html>`
}

export function BuilderWorkspace({ initialPrompt, onBack }: { initialPrompt: string; onBack: (prompt: string) => void }) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const columnsRef = useRef<HTMLDivElement>(null)
  const [siteHistory, setSiteHistory] = useState<WebsiteDraft[]>(() => [createSampleDraft(initialPrompt)])
  const [versionIndex, setVersionIndex] = useState(0)
  const [siteNameDraft, setSiteNameDraft] = useState(siteHistory[0].siteName)
  const [chatDraft, setChatDraft] = useState('')
  const [messages, setMessages] = useState<DraftMessage[]>([
    { role: 'you', text: initialPrompt },
    { role: 'lornet', text: 'I made a sample starting point from your idea. Click highlighted text in the preview to edit it.' },
  ])
  const [buildStep, setBuildStep] = useState(0)
  const [chatWidth, setChatWidth] = useState(38)
  const [isDragging, setIsDragging] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'phone'>('desktop')
  const [mobileTab, setMobileTab] = useState<'chat' | 'preview'>('preview')
  const [selectedField, setSelectedField] = useState<EditableKey | null>(null)
  const [editingText, setEditingText] = useState('')
  const [chatNotice, setChatNotice] = useState('')
  const [publishNotice, setPublishNotice] = useState('')
  const site = siteHistory[versionIndex]
  const previewDocument = useMemo(() => renderPreviewDocument(site), [site])
  const complete = buildStep >= buildStatuses.length

  useEffect(() => {
    const timers = buildStatuses.map((_, index) => window.setTimeout(() => setBuildStep(index + 1), 520 + index * 510))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  useEffect(() => {
    if (!isDragging) return
    const handleMove = (event: globalThis.PointerEvent) => {
      const bounds = columnsRef.current?.getBoundingClientRect()
      if (!bounds) return
      const nextWidth = ((event.clientX - bounds.left) / bounds.width) * 100
      setChatWidth(Math.max(30, Math.min(48, nextWidth)))
    }
    const handleUp = () => setIsDragging(false)
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
  }, [isDragging])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return
      const data = event.data as { type?: string; key?: string; text?: string } | null
      if (!data || data.type !== 'lornet-inline-edit' || !data.key || !editableKeys.has(data.key) || typeof data.text !== 'string') return
      setSelectedField(data.key as EditableKey)
      setEditingText(data.text.slice(0, 500))
      setChatNotice('Text selected from your preview. Edit it below, then save the version.')
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  function saveVersion(nextSite: WebsiteDraft, assistantText: string) {
    const nextHistory = [...siteHistory.slice(0, versionIndex + 1), nextSite].slice(-30)
    setSiteHistory(nextHistory)
    setVersionIndex(nextHistory.length - 1)
    setSiteNameDraft(nextSite.siteName)
    setMessages((current) => [...current, { role: 'lornet', text: assistantText }])
    setChatNotice('Sample change saved as a new local version.')
  }

  function editSiteField(key: EditableKey, text: string) {
    saveVersion({ ...site, [key]: text } as WebsiteDraft, 'Updated the selected text in this sample draft.')
    setSelectedField(null)
    setEditingText('')
  }

  function saveSiteName() {
    const nextName = siteNameDraft.trim().slice(0, 60)
    if (nextName && nextName !== site.siteName) saveVersion({ ...site, siteName: nextName }, 'Updated the site name.')
    else setSiteNameDraft(site.siteName)
  }

  function restoreVersion(index: number) {
    setVersionIndex(index)
    setSiteNameDraft(siteHistory[index].siteName)
    setHistoryOpen(false)
  }

  function sendChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const instruction = chatDraft.trim()
    if (!instruction) return
    setMessages((current) => [...current, { role: 'you', text: instruction }])
    setChatDraft('')
    setChatNotice('')
    const lower = instruction.toLowerCase()
    if (/darker|dark mode|night/.test(lower)) {
      saveVersion({ ...site, theme: 'dark' }, 'Switched this sample to its dark palette.')
    } else if (/lighter|light mode|day/.test(lower)) {
      saveVersion({ ...site, theme: 'light' }, 'Switched this sample to its light palette.')
    } else if (/contact|contact form/.test(lower)) {
      saveVersion({ ...site, showContact: true }, 'Added a sample contact section.')
    } else if (/shorter|shorten/.test(lower)) {
      saveVersion({ ...site, heroCopy: 'A simple first page with the details your visitors need.' }, 'Shortened the sample introduction.')
    } else {
      setMessages((current) => [...current, { role: 'lornet', text: 'This is a sample workspace. AI-powered edits arrive in the next stage.' }])
    }
  }

  function useSuggestion(suggestion: string) {
    setChatDraft(suggestion)
  }

  function handleSplitterKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') setChatWidth((width) => Math.max(30, width - 3))
    if (event.key === 'ArrowRight') setChatWidth((width) => Math.min(48, width + 3))
  }

  function publishPreview() {
    setPublishNotice('Publishing becomes available after saving and hosting are connected.')
  }

  const chatPaneClass = mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
  const previewPaneClass = mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'
  const frameWidth = device === 'phone' ? 'max-w-[390px]' : device === 'tablet' ? 'max-w-[820px]' : 'w-full'

  return (
    <main className="builder-workspace flex min-h-screen flex-col bg-background text-foreground">
      <header className="workspace-topbar sticky top-0 z-20 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Button type="button" variant="ghost" size="icon" aria-label="Back to home" onClick={() => onBack(site.prompt)}><ArrowLeft data-icon /></Button>
          <LornetBrand compact markClassName="size-8 rounded-lg" />
          <label className="min-w-0">
            <span className="sr-only">Site name</span>
            <Input value={siteNameDraft} maxLength={60} onChange={(event) => setSiteNameDraft(event.target.value)} onBlur={saveSiteName} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} className="h-10 w-[150px] border-transparent bg-transparent px-2 text-sm font-semibold md:w-[210px]" />
          </label>
          <span className="hidden rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[10px] font-medium text-warning sm:inline-flex">Sample draft</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 sm:flex" role="group" aria-label="Version controls">
            <Button type="button" variant="ghost" size="icon" aria-label="Undo" disabled={versionIndex === 0} onClick={() => { setVersionIndex((index) => index - 1); setSiteNameDraft(siteHistory[versionIndex - 1]?.siteName || site.siteName) }}><Undo2 data-icon /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Redo" disabled={versionIndex >= siteHistory.length - 1} onClick={() => { setVersionIndex((index) => index + 1); setSiteNameDraft(siteHistory[versionIndex + 1]?.siteName || site.siteName) }}><Redo2 data-icon /></Button>
            <div className="relative">
              <Button type="button" variant="ghost" size="sm" aria-expanded={historyOpen} onClick={() => setHistoryOpen((open) => !open)}><History data-icon="inline-start" />History</Button>
              {historyOpen && <div className="absolute right-0 top-11 z-30 w-56 rounded-xl border border-border bg-card p-2 shadow-lg">{siteHistory.map((version, index) => <button key={`${index}-${version.siteName}`} type="button" onClick={() => restoreVersion(index)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-muted"><span>Version {index + 1}</span><span className="text-muted-foreground">{version.siteName}</span></button>)}</div>}
            </div>
          </div>
          <div className="hidden items-center gap-1 border-l border-border pl-2 lg:flex" role="group" aria-label="Preview size">
            {([{ id: 'desktop', label: 'Desktop', icon: Monitor }, { id: 'tablet', label: 'Tablet', icon: Tablet }, { id: 'phone', label: 'Phone', icon: Smartphone }] as const).map(({ id, label, icon: Icon }) => <Button key={id} type="button" variant={device === id ? 'secondary' : 'ghost'} size="icon" aria-label={`${label} preview`} aria-pressed={device === id} onClick={() => setDevice(id)}><Icon data-icon /></Button>)}
          </div>
          <Button type="button" variant="default" onClick={publishPreview}>Publish <ArrowUpRight data-icon="inline-end" /></Button>
          <ThemeToggle />
        </div>
      </header>
      <div className="flex items-center gap-2 border-b border-border bg-surface-2/60 px-4 py-2.5 text-xs text-muted-foreground sm:px-6" role="status" aria-live="polite">
        {complete ? <Check size={14} className="text-success" /> : <span className="size-2 animate-pulse rounded-full bg-accent" />}
        <span>{complete ? buildStatuses[3] : buildStatuses[Math.min(buildStep, buildStatuses.length - 1)]}</span>
        {!complete && <span className="ml-auto h-1 w-28 overflow-hidden rounded-full bg-border"><span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(8, (buildStep / buildStatuses.length) * 100)}%` }} /></span>}
        {publishNotice && <span className="ml-auto hidden text-warning sm:inline">{publishNotice}</span>}
      </div>

      <div ref={columnsRef} className="workspace-columns grid min-h-0 flex-1" style={{ '--chat-width': `${chatWidth}%` } as CSSProperties}>
        <aside className={`workspace-chat-pane ${chatPaneClass} min-h-0 flex-col border-r border-border bg-surface`}>
          <div className="border-b border-border px-5 py-4"><p className="text-sm font-semibold">Your brief</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{site.prompt}</p></div>
          <div className="flex-1 overflow-y-auto px-4 py-5">
            <div className="flex flex-col gap-4">
              {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'you' ? 'ml-auto bg-accent text-primary-foreground' : 'mr-auto border border-border bg-surface-2 text-foreground'}`}>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[.12em] opacity-65">{message.role === 'you' ? 'You' : 'Lornet · sample'}</p>
                <p>{message.text}</p>
              </div>)}
              {selectedField && <form onSubmit={(event) => { event.preventDefault(); editSiteField(selectedField, editingText) }} className="flex flex-col gap-2 rounded-xl border border-accent/30 bg-accent-soft/40 p-3">
                <label htmlFor="inline-edit" className="text-xs font-semibold">Edit selected text</label>
                <Textarea id="inline-edit" value={editingText} maxLength={500} onChange={(event) => setEditingText(event.target.value)} className="min-h-20 bg-background text-sm" />
                <div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" onClick={() => setSelectedField(null)}>Cancel</Button><Button type="submit" size="sm">Save version</Button></div>
              </form>}
              {chatNotice && <p role="status" className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">{chatNotice}</p>}
            </div>
          </div>
          <div className="border-t border-border p-4">
            <div className="mb-3 flex flex-wrap gap-2">{['Change colors', 'Add a contact section', 'Make it shorter'].map((suggestion) => <Button key={suggestion} type="button" variant="outline" className="h-9 rounded-full px-3 text-xs" onClick={() => useSuggestion(suggestion)}>{suggestion}</Button>)}</div>
            <form onSubmit={sendChat} className="flex items-end gap-2 rounded-xl border border-border bg-background p-2">
              <label htmlFor="workspace-chat" className="sr-only">Ask Lornet to change your sample site</label>
              <Textarea id="workspace-chat" value={chatDraft} maxLength={1000} onChange={(event) => setChatDraft(event.target.value)} placeholder="Ask for a change…" className="min-h-11 max-h-32 resize-y border-0 bg-transparent px-2 py-2 text-sm shadow-none focus-visible:ring-0" />
              <Button type="submit" size="icon" aria-label="Send change request" disabled={!chatDraft.trim()}><Send data-icon /></Button>
            </form>
          </div>
        </aside>

        <div className="workspace-divider hidden cursor-col-resize items-center justify-center bg-surface-2 hover:bg-accent-soft lg:flex" role="separator" aria-label="Resize chat and preview panels" aria-orientation="vertical" aria-valuemin={30} aria-valuemax={48} aria-valuenow={Math.round(chatWidth)} tabIndex={0} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setIsDragging(true) }} onPointerUp={() => setIsDragging(false)} onKeyDown={handleSplitterKey}>
          <span className="h-12 w-1 rounded-full bg-border" />
        </div>

        <section className={`workspace-preview-pane ${previewPaneClass} min-h-0 flex-col bg-surface-2/70`} aria-label="Website preview">
          <div className="flex min-h-11 items-center justify-between border-b border-border bg-background/80 px-4 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-success"/>Preview · sample only</span>
            <span>Click highlighted copy to edit</span>
          </div>
          <div className="flex min-h-0 flex-1 items-start justify-center overflow-auto p-4 sm:p-6">
            <div className={`workspace-device-frame ${frameWidth} h-full min-h-[560px] overflow-hidden rounded-xl border border-border bg-background shadow-[var(--shadow-soft)]`}>
              <iframe ref={frameRef} title={`Sample website preview for ${site.siteName}`} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={previewDocument} className="size-full min-h-[560px] border-0" />
            </div>
          </div>
        </section>
      </div>

      <nav className="workspace-mobile-tabs fixed inset-x-0 bottom-0 z-30 hidden border-t border-border bg-background p-2" aria-label="Workspace view">
        <Button type="button" variant={mobileTab === 'chat' ? 'secondary' : 'ghost'} className="flex-1" aria-pressed={mobileTab === 'chat'} onClick={() => setMobileTab('chat')}>Chat</Button>
        <Button type="button" variant={mobileTab === 'preview' ? 'secondary' : 'ghost'} className="flex-1" aria-pressed={mobileTab === 'preview'} onClick={() => setMobileTab('preview')}>Preview</Button>
      </nav>
    </main>
  )
}
