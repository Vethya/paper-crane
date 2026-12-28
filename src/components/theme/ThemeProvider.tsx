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

let fading = false

export function isThemeFading() {
  return fading
}

// Fades from a snapshot of the old theme to the new one. Switches at once in
// browsers that cannot do that, and for people who prefer reduced motion.
// Ignores a switch during a fade, because restarting it makes the page flash.
export function fadeToTheme(theme: ThemeMode) {
  if (fading) return

  if (
    !document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return applyTheme(theme)

  fading = true
  const fade = document.startViewTransition(() => applyTheme(theme))
  // Rejects when the fade is skipped, such as in a hidden tab. The theme still
  // changes.
  fade.ready.catch(() => {})
  void fade.finished.finally(() => {
    fading = false
  })
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applyTheme(getStoredTheme())
  }, [])

  return children
}
