'use client'

import type { MouseEvent } from 'react'
import { navItems } from './landingData'

// The page scrolls inside <body>, so the smooth scrolling set on <html> does
// not reach plain #links.
function scrollToSection(event: MouseEvent<HTMLAnchorElement>) {
  const hash = event.currentTarget.hash
  const section = document.querySelector(hash)
  if (!section) return

  event.preventDefault()
  window.history.pushState(null, '', hash)
  section.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth'
  })
}

export function LandingNav({ className }: { className?: string }) {
  return navItems.map((item) => (
    <a
      key={item.href}
      href={item.href}
      onClick={scrollToSection}
      className={className}
    >
      {item.label}
    </a>
  ))
}
