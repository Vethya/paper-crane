import type { ReactNode } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/core/Logo'
import { findAiApp } from './apps'

export function AppTile({
  clientId,
  name
}: {
  clientId: string | null
  name: string
}) {
  const app = findAiApp(clientId)
  return (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-app-card border border-app-controlBorder bg-app-control text-lg font-semibold text-white"
    >
      {app ? <app.Logo className="h-6 w-6" /> : name[0]?.toUpperCase()}
    </span>
  )
}

interface Props {
  clientId: string | null
  name: string
  title: string
  description: string
  children: ReactNode
}

/** The card for each step of connecting an app: Paper Crane beside the app. */
export function ConnectCard({
  clientId,
  name,
  title,
  description,
  children
}: Props) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-app-background px-4 py-8">
      <div className="w-full max-w-sm rounded-app-panel border border-app-border bg-app-surface p-6 sm:p-8">
        <div className="flex items-center justify-center gap-3">
          <Logo />
          <span aria-hidden="true" className="flex gap-1">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="h-1 w-1 rounded-full bg-slate-500" />
            ))}
          </span>
          <AppTile clientId={clientId} name={name} />
        </div>
        <h1 className="mt-6 text-balance text-center text-lg font-semibold text-white [overflow-wrap:anywhere]">
          {title}
        </h1>
        <p className="mt-1 text-balance text-center text-sm text-slate-400">
          {description}
        </p>
        {children}
      </div>
    </main>
  )
}

/** Replaces a step when its link is incomplete or too old to use. */
export function ExpiredLink() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-app-background px-4 py-8">
      <Logo />
      <div className="mt-8 w-full max-w-sm rounded-app-panel border border-app-border bg-app-surface p-6 text-center sm:p-8">
        <h1 className="text-lg font-semibold text-white">
          This link has expired
        </h1>
        <p className="mt-1 text-balance text-sm text-slate-400">
          Go back to the app you were connecting and try again.
        </p>
        <Link
          href="/resumes"
          className="mt-6 flex h-10 items-center justify-center rounded-app-button border border-app-border bg-app-control px-4 text-sm font-medium text-white transition hover:bg-app-controlHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Go to My Resumes
        </Link>
      </div>
    </main>
  )
}
