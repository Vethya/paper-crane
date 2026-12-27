'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { AccountMenu } from '@/components/account/AccountMenu'
import { Logo } from '@/components/core/Logo'
import { LibraryNav } from '@/components/library/LibraryNav'
import { authClient } from '@/db/auth-client'

// Shared by the Resumes and Components pages. A layout stays mounted when the
// page inside it changes, so the menu highlight can slide between them.
export default function LibraryLayout({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession()
  const router = useRouter()
  const pathname = usePathname()
  const signedOut = !isPending && !session

  useEffect(() => {
    if (signedOut) router.replace('/login')
  }, [signedOut, router])

  if (signedOut) return null

  const logo = (
    <Link
      href="/resumes"
      className="rounded-app-small px-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Logo scale={0.875} />
    </Link>
  )

  return (
    <div className="min-h-dvh bg-app-background text-slate-100 md:grid md:h-dvh md:grid-cols-[13.625rem_minmax(0,1fr)]">
      <aside className="hidden min-h-0 flex-col p-[13px] pt-[21px] md:flex">
        <div>{logo}</div>
        <LibraryNav className="mt-[35px]" />
        <div className="mt-auto">
          <AccountMenu row />
        </div>
      </aside>

      <div className="px-4 pb-1.5 pt-3.5 md:hidden">
        <div className="-ml-[11px] mb-3.5 flex h-9 items-center justify-between">
          {logo}
          <AccountMenu />
        </div>
        <LibraryNav tabs />
      </div>

      {/* Keyed, so each page starts at its top. */}
      {/* Signing in remounts the page, so nothing can be started before it. */}
      <main
        inert={isPending}
        key={pathname}
        className="px-4 pb-10 pt-[18px] md:my-2.5 md:mr-2.5 md:overflow-y-auto md:rounded-app-panel md:bg-app-surface md:px-[38px] md:pb-12 md:pt-6"
      >
        <div className="mx-auto max-w-[62.5rem]">{children}</div>
      </main>
    </div>
  )
}
