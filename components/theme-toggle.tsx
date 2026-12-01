'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Theme = 'light' | 'dark'

function getResolvedTheme(): Theme {
  const explicitTheme = document.documentElement.dataset.theme
  if (explicitTheme === 'light' || explicitTheme === 'dark') return explicitTheme
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light')

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const syncWithSystem = () => {
      if (!document.documentElement.dataset.theme) setTheme(media.matches ? 'dark' : 'light')
    }
    setTheme(getResolvedTheme())
    media.addEventListener('change', syncWithSystem)
    return () => media.removeEventListener('change', syncWithSystem)
  }, [])

  function toggleTheme() {
    const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    root.dataset.theme = nextTheme
    root.classList.toggle('dark', nextTheme === 'dark')
    root.classList.toggle('light', nextTheme === 'light')
    setTheme(nextTheme)
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = `lornet-theme=${nextTheme}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`
  }

  const nextLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={nextLabel} aria-pressed={theme === 'dark'} onClick={toggleTheme}>
      {theme === 'dark' ? <Sun data-icon /> : <Moon data-icon />}
    </Button>
  )
}
