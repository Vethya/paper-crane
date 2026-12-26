'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '../core/Logo'
import { AccountMenu } from '../account/AccountMenu'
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
import { cn } from '@/lib/utils'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  className?: string
}

export function Header({ className }: HeaderProps) {
  const { data: session } = authClient.useSession()
  const searchParams = useSearchParams()
  const resumeId = searchParams.get('id')
  const formData = useAtomValue(formDataAtom)
  const saveState = useAutoSave(resumeId, formData)
  const reviewing = useAtomValue(agentPendingEditsAtom).some(
    (e) => e.status === 'pending'
  )

  return (
    <header
      className={cn(
        'relative grid h-[3.75rem] w-full shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 sm:h-[3.375rem] sm:grid-cols-[1fr_minmax(0,auto)_1fr] sm:px-[1.1875rem]',
        className
      )}
    >
      <Link
        href={session ? '/resumes' : '/'}
        className={cn(
          'justify-self-start rounded-app-small focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          resumeId && 'max-sm:hidden'
        )}
      >
        <Logo scale={0.875} />
      </Link>
      <div className="flex min-w-0 items-center max-sm:empty:hidden">
        {resumeId && (
          <>
            {/* Phones have no room for the logo beside the title. */}
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="shrink-0 sm:hidden"
            >
              <Link href="/resumes" aria-label="Back to resumes">
                <ChevronLeftIcon />
              </Link>
            </Button>
            <ResumeTitle key={resumeId} resumeId={resumeId} />
          </>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5">
        {resumeId && <TagPicker />}

        {resumeId && <SaveStatus state={saveState} reviewing={reviewing} />}

        <AccountMenu showResumesLink />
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
        className="h-10 w-[17rem] min-w-0 rounded-full bg-app-control px-[13px] text-base font-semibold text-white focus:outline-none focus:ring-2 focus:ring-ring sm:h-8 sm:text-center sm:text-sm"
      />
    )

  return (
    <button
      type="button"
      title="Rename"
      onClick={() => setDraft(title)}
      className="h-10 min-w-0 truncate rounded-full px-[13px] text-base font-semibold text-white transition-colors hover:bg-app-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-8 sm:max-w-[17rem] sm:text-sm"
    >
      {title || 'Untitled resume'}
    </button>
  )
}
