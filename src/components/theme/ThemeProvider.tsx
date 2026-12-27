'use client'

import { useEffect } from 'react'

export const THEME_STORAGE_KEY = 'paper-crane-theme'

export type ThemeMode = 'light' | 'dark'

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark'

  return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light'
    ? 'light'
    : 'dark'
}

export function applyTheme(theme: ThemeMode) {
  const root = document.documentElement
  // Buttons and fields fade their own colors. Reading the layout applies the
  // new ones while that is off, so the whole page changes together.
  root.classList.add('theme-switching')
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
  void root.offsetHeight
  root.classList.remove('theme-switching')
  window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  window.dispatchEvent(new CustomEvent('themechange', { detail: theme }))
}

// Fades from a snapshot of the old theme to the new one. Switches at once in
// browsers that cannot do that, and for people who prefer reduced motion.
export function fadeToTheme(theme: ThemeMode) {
  if (
    !document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return applyTheme(theme)

  // Rejects when the fade is skipped, such as by a second switch. The theme
  // still changes.
  document.startViewTransition(() => applyTheme(theme)).ready.catch(() => {})
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applyTheme(getStoredTheme())
  }, [])

  return children
}
