'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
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
import { saveStateAtom } from '@/atoms/saveState'
import { TagPicker } from './TagPicker'
import { SaveStatus } from './SaveStatus'
import { useAutoSave } from '@/hooks/useAutoSave'
import { usePatchResume, useResumeSaver } from '@/hooks/useResumeSaver'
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
  useAutoSave(resumeId, formData)
  const saveState = useAtomValue(saveStateAtom)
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

// The newest rename sent for each resume. A failed rename keeps retrying after
// its editor closes, so it must not replace a name chosen later.
const latestRename = new Map<string, number>()

function ResumeTitle({ resumeId }: { resumeId: string }) {
  const loadedId = useAtomValue(loadedResumeIdAtom)
  const loadError = useAtomValue(resumeLoadErrorAtom)
  const patchResume = usePatchResume()
  const [title, setTitle] = useAtom(resumeTitleAtom)
  const [draft, setDraft] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const saveTitle = useCallback(
    async (id: string, title: string, revision: number) => {
      if (revision < (latestRename.get(id) ?? 0)) return
      latestRename.set(id, revision)
      await patchResume(id, JSON.stringify({ title }))
    },
    [patchResume]
  )
  // Every rename is a real change, so the empty baseline never matches one.
  const saverRef = useResumeSaver('title', resumeId, saveTitle, '')

  useEffect(() => {
    if (draft !== null) inputRef.current?.select()
  }, [draft !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  function commit() {
    const next = draft?.trim()
    const saver = saverRef.current
    setDraft(null)
    if (!next || !saver) return
    // Confirming a name that is not saved yet tries again.
    if (next === title && !saver.hasUnsavedChanges()) return
    setTitle(next)
    saver.overwrite(next)
    void saver.flush()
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
