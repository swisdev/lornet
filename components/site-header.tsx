'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Dices, Heart, LogOut, Menu, Search, Shield, Trophy, X } from 'lucide-react'
import { toast } from 'sonner'
import { SiteLogo } from '@/components/site-logo'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/components/providers'
import { games } from '@/lib/games'
import { getDisplayName, getInitials } from '@/lib/auth'

function HeaderInner() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { user, loading, isAdmin, signOut } = useAuth()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const desktopSearchRef = useRef<HTMLInputElement>(null)
  const mobileSearchRef = useRef<HTMLInputElement>(null)
  const urlQuery = searchParams.get('q') ?? ''
  const favoritesView = searchParams.get('view') === 'favorites'

  useEffect(() => {
    setQuery(urlQuery)
  }, [urlQuery])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname, urlQuery, favoritesView])

  useEffect(() => {
    const current = new URLSearchParams(window.location.search).get('q') ?? ''
    if (query.trim() === current) return
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search)
      if (query.trim()) params.set('q', query.trim())
      else params.delete('q')
      const search = params.toString()
      router.replace(`/${search ? `?${search}` : ''}`, { scroll: false })
    }, 220)
    return () => window.clearTimeout(timer)
  }, [query, router])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping = Boolean(
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable),
      )
      if (event.key === '/' && !isTyping) {
        const visible = [desktopSearchRef.current, mobileSearchRef.current].find((input) => input && input.offsetParent !== null)
        if (visible) {
          event.preventDefault()
          visible.focus()
          visible.select()
        }
      }
      if (event.key === 'Escape' && menuOpen) setMenuOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [menuOpen])

  function goRandom() {
    const pick = games[Math.floor(Math.random() * games.length)]
    setMenuOpen(false)
    router.push(`/play/${pick.slug}`)
  }

  function toggleFavoritesFilter() {
    const params = new URLSearchParams(searchParams.toString())
    if (favoritesView) params.delete('view')
    else params.set('view', 'favorites')
    const search = params.toString()
    setMenuOpen(false)
    router.push(`/${search ? `?${search}` : ''}`)
  }

  async function handleSignOut() {
    await signOut()
    toast.success('You have been logged out.')
    setMenuOpen(false)
    router.push('/')
  }

  const inputClass =
    'h-10 w-full rounded-xl border border-[#1f2937] bg-[#111827] pl-9 pr-12 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/80 focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/15'

  return (
    <header className="sticky top-0 z-40 border-b border-[#1f2937]/80 bg-[#0b0f19]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <SiteLogo />

        <form role="search" className="relative ml-2 hidden min-w-0 flex-1 md:block" onSubmit={(event) => event.preventDefault()}>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            ref={desktopSearchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search games or categories"
            aria-label="Search games"
            className={inputClass}
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-[#263244] bg-[#0b1220] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:block">
            /
          </kbd>
        </form>

        <nav className="ml-auto flex items-center gap-1.5" aria-label="Main navigation">
          <Button type="button" variant="ghost" size="sm" onClick={goRandom} className="h-10 rounded-xl px-3 text-muted-foreground hover:text-white" aria-label="Play a random game">
            <Dices data-icon="inline-start" />
            <span className="hidden lg:inline">Random</span>
          </Button>

          <Button
            type="button"
            variant={favoritesView ? 'secondary' : 'ghost'}
            size="sm"
            aria-pressed={favoritesView}
            onClick={toggleFavoritesFilter}
            className={`h-10 rounded-xl px-3 ${favoritesView ? 'text-cyan-200' : 'text-muted-foreground hover:text-white'}`}
            aria-label={favoritesView ? 'Show all games' : 'Show favorites'}
          >
            <Heart data-icon="inline-start" className={favoritesView ? 'fill-cyan-300 text-cyan-300' : undefined} />
            <span className="hidden lg:inline">Favorites</span>
          </Button>

          <Link href="/#polls" className="hidden h-10 items-center gap-2 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:text-white lg:inline-flex">
            <Trophy size={15} /> Polls
          </Link>

          {isAdmin && (
            <Link href="/admin" className="hidden h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-cyan-300 transition-colors hover:bg-cyan-400/10 lg:inline-flex">
              <Shield size={15} /> Admin
            </Link>
          )}

          {loading ? (
            <span className="size-9 animate-pulse rounded-full bg-[#1f2937]" aria-hidden="true" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="rounded-full outline-none ring-cyan-400/50 focus-visible:ring-2"
                aria-label="Account menu"
              >
                <Avatar className="size-9 border border-[#263244]">
                  <AvatarFallback className="bg-gradient-to-br from-cyan-500/30 to-indigo-500/30 text-xs font-semibold text-cyan-100">
                    {getInitials(user.email, (user.user_metadata?.display_name as string | undefined) ?? null)}
                  </AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="py-2">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {getDisplayName(user.email, (user.user_metadata?.display_name as string | undefined) ?? null)}
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] font-normal text-muted-foreground">{user.email}</span>
                  {isAdmin && (
                    <span className="mt-2 inline-flex rounded-md bg-cyan-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                      Admin
                    </span>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/?view=favorites')}>
                  <Heart /> My favorites
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onClick={() => router.push('/admin')}>
                    <Shield /> Admin panel
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void handleSignOut()}>
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link href="/login" className="hidden h-10 items-center rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:text-white sm:inline-flex">
                Log in
              </Link>
              <Link href="/signup" className={buttonVariants({ className: 'h-10 rounded-xl px-4' })}>
                Sign up
              </Link>
            </>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 rounded-xl md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X data-icon /> : <Menu data-icon />}
          </Button>
        </nav>
      </div>

      {menuOpen && (
        <div className="border-t border-[#1f2937] bg-[#0b0f19] px-4 py-4 md:hidden">
          <form role="search" className="relative" onSubmit={(event) => event.preventDefault()}>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              ref={mobileSearchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search games or categories"
              aria-label="Search games"
              className={inputClass}
            />
          </form>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="sm" className="h-10 justify-center rounded-xl" onClick={goRandom}>
              <Dices data-icon="inline-start" /> Random
            </Button>
            <Button
              type="button"
              variant={favoritesView ? 'secondary' : 'outline'}
              size="sm"
              className="h-10 justify-center rounded-xl"
              aria-pressed={favoritesView}
              onClick={toggleFavoritesFilter}
            >
              <Heart data-icon="inline-start" /> Favorites
            </Button>
            <Link href="/#polls" onClick={() => setMenuOpen(false)} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'h-10 justify-center rounded-xl' })}>
              <Trophy data-icon="inline-start" /> Polls
            </Link>
            {isAdmin && (
              <Link href="/admin" onClick={() => setMenuOpen(false)} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'h-10 justify-center rounded-xl text-cyan-300' })}>
                <Shield data-icon="inline-start" /> Admin
              </Link>
            )}
            {user ? (
              <Button type="button" variant="outline" size="sm" className="col-span-2 h-10 justify-center rounded-xl" onClick={() => void handleSignOut()}>
                <LogOut data-icon="inline-start" /> Log out ({user.email})
              </Button>
            ) : (
              <Link href="/login" onClick={() => setMenuOpen(false)} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'h-10 justify-center rounded-xl' })}>
                Log in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#1f2937]/80 bg-[#0b0f19]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <SiteLogo />
        <span className="size-9 animate-pulse rounded-full bg-[#1f2937]" aria-hidden="true" />
      </div>
    </header>
  )
}

export function SiteHeader() {
  return (
    <Suspense fallback={<HeaderFallback />}>
      <HeaderInner />
    </Suspense>
  )
}
