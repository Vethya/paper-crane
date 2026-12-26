'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '../core/Logo'
import { AccountMenu } from '../account/AccountMenu'
import { LibraryNav } from '../library/LibraryNav'
import { authClient } from '@/db/auth-client'
import { useAtom, useAtomValue } from 'jotai'
import { formDataAtom } from '@/atoms/formData'
import {
  resumeTitleAtom,
  loadedResumeIdAtom,
  resumeLoadErrorAtom
} from '@/atoms/resume'
import { Skeleton } from '@/components/ui/skeleton'
import { agentPendingEditsAtom } from '@/atoms/agentEdits'
import { TagPicker } from './TagPicker'
import { SaveStatus } from './SaveStatus'
import { useAutoSave } from '@/hooks/useAutoSave'
import { usePatchResume } from '@/hooks/useResumeSaver'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

interface HeaderProps {
  className?: string
  showTags?: boolean
}

export function Header({ className, showTags = true }: HeaderProps) {
  const { data: session } = authClient.useSession()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const resumeId = searchParams.get('id')
  const formData = useAtomValue(formDataAtom)
  const saveState = useAutoSave(resumeId, formData)
  const reviewing = useAtomValue(agentPendingEditsAtom).some(
    (e) => e.status === 'pending'
  )

  const showLibraryNav = pathname === '/resumes' || pathname === '/components'

  return (
    <header
      className={twMerge(
        clsx(
          'relative flex h-14 w-full items-center justify-between gap-4 border-b px-3 sm:px-6',
          className
        )
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Link href={session ? '/resumes' : '/'} className="shrink-0">
          <Logo />
        </Link>
        {resumeId && pathname === '/generator' && (
          <>
            <span className="text-slate-500" aria-hidden="true">
              /
            </span>
            <ResumeTitle key={resumeId} resumeId={resumeId} />
          </>
        )}
      </div>

      {showLibraryNav && (
        <LibraryNav className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:flex" />
      )}

      <div className="flex items-center gap-3">
        {resumeId && showTags && <TagPicker />}

        {resumeId && <SaveStatus state={saveState} reviewing={reviewing} />}

        <AccountMenu showResumesLink={!showLibraryNav} />
      </div>
    </header>
  )
}

function ResumeTitle({ resumeId }: { resumeId: string }) {
  const loadedId = useAtomValue(loadedResumeIdAtom)
  const loadError = useAtomValue(resumeLoadErrorAtom)
  const patchResume = usePatchResume()
  const [title, setTitle] = useAtom(resumeTitleAtom)
  const [draft, setDraft] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const renameVersion = useRef(0)

  useEffect(() => {
    // Invalidate requests when this resume changes or its header unmounts.
    return () => {
      renameVersion.current += 1
    }
  }, [resumeId])

  useEffect(() => {
    if (draft !== null) inputRef.current?.select()
  }, [draft !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  async function commit() {
    const next = draft?.trim()
    setDraft(null)
    if (!next || next === title) return
    const previous = title
    const version = ++renameVersion.current
    setTitle(next)
    const accepted = await patchResume(
      resumeId,
      JSON.stringify({ title: next })
    ).catch(() => false)
    if (!accepted && renameVersion.current === version) {
      setTitle((current) => (current === next ? previous : current))
    }
  }

  if (loadedId !== resumeId)
    return loadError ? (
      <span className="text-sm text-slate-400">Resume unavailable</span>
    ) : (
      <Skeleton className="h-5 w-32" />
    )

  if (draft !== null)
    return (
      <input
        ref={inputRef}
        aria-label="Resume title"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') setDraft(null)
        }}
        className="h-8 w-64 rounded-app-button border border-app-borderStrong bg-transparent px-2 text-sm font-medium text-white focus:outline-none"
      />
    )

  return (
    <button
      type="button"
      title="Rename"
      onClick={() => setDraft(title)}
      className="h-8 min-w-0 truncate rounded-app-button px-2 text-sm font-medium text-white transition-colors hover:bg-app-hover"
    >
      {title || 'Untitled resume'}
    </button>
  )
}
