'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { motion, MotionConfig } from 'framer-motion'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { componentsQuery, resumesQuery } from '@/lib/queries'
import { cn } from '@/lib/utils'

interface LibraryNavProps {
  // Side by side, for phones. Otherwise a column, for the sidebar.
  tabs?: boolean
  className?: string
}

export function LibraryNav({ tabs = false, className }: LibraryNavProps) {
  const pathname = usePathname()
  const account = useQueryAccount()
  const resumes = useQuery(resumesQuery(account)).data
  const components = useQuery(componentsQuery(account)).data
  const links = [
    { href: '/resumes', label: 'Resumes', count: resumes?.length },
    { href: '/components', label: 'Components', count: components?.length }
  ]

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
    >
      <nav
        aria-label="Library"
        className={cn(
          'flex',
          tabs
            ? 'gap-0.5 rounded-full bg-app-surface p-1'
            : 'flex-col gap-[3px]',
          className
        )}
      >
        {links.map(({ href, label, count }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex items-center text-sm font-semibold transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                tabs
                  ? 'h-[38px] flex-1 justify-center gap-1.5 rounded-full'
                  : 'h-[37px] justify-between rounded-app-button px-3.5',
                active ? 'text-white' : 'text-slate-400'
              )}
            >
              {active && (
                <motion.span
                  layoutId={tabs ? 'library-tab' : 'library-link'}
                  className={cn(
                    'absolute inset-0 bg-app-control',
                    tabs ? 'rounded-full' : 'rounded-app-button'
                  )}
                />
              )}
              <span className="relative">{label}</span>
              <span className="relative text-[0.8125rem] tabular-nums">
                {count}
              </span>
            </Link>
          )
        })}
      </nav>
    </MotionConfig>
  )
}
