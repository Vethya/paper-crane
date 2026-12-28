'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'

const ComponentsDemo = dynamic(
  () => import('./ComponentsDemo').then((module) => module.ComponentsDemo),
  { ssr: false }
)

// The demo uses the editor's own parts, which are heavy. They load when the
// visitor gets close, so they don't slow down the first screen.
export function LazyComponentsDemo() {
  const container = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    if (!container.current) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setNear(true)
        observer.disconnect()
      },
      // <body> is what scrolls. Without it as the root, the margin does nothing.
      { root: document.body, rootMargin: '1200px 0px' }
    )
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  // As tall as the demo with its buttons, so nothing moves when it loads.
  return (
    <div ref={container} className="min-h-[56.625rem] md:min-h-[52.5625rem]">
      {near && <ComponentsDemo />}
    </div>
  )
}
