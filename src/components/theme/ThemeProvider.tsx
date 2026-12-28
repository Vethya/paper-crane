'use client'

import { useEffect, useLayoutEffect } from 'react'
import { usePathname } from 'next/navigation'
import { THEME_STORAGE_KEY } from './themeScript'

export type ThemeMode = 'light' | 'dark'

const DARK_DEVICE = '(prefers-color-scheme: dark)'

function getDeviceTheme(): ThemeMode {
  return window.matchMedia(DARK_DEVICE).matches ? 'dark' : 'light'
}

// The theme the user picked, or the device's until they pick one.
export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark'

  const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
  if (!saved) return getDeviceTheme()
  return saved === 'light' ? 'light' : 'dark'
}

// Shows a theme and saves it as the user's pick.
export function applyTheme(theme: ThemeMode) {
  window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  showTheme(theme)
}

function showTheme(theme: ThemeMode) {
  const root = document.documentElement
  // Buttons and fields fade their own colors. Reading the layout applies the
  // new ones while that is off, so the whole page changes together.
  root.classList.add('theme-switching')
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
  void root.offsetHeight
  root.classList.remove('theme-switching')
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

// A layout effect runs before the paint, so a link from the landing page to the
// app never shows the wrong theme. React warns about one on the server.
const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // The landing page has no theme switch, so it always follows the device.
  const onLandingPage = usePathname() === '/'

  useBrowserLayoutEffect(() => {
    const update = () =>
      showTheme(onLandingPage ? getDeviceTheme() : getStoredTheme())
    update()

    const device = window.matchMedia(DARK_DEVICE)
    device.addEventListener('change', update)
    return () => device.removeEventListener('change', update)
  }, [onLandingPage])

  return children
}
