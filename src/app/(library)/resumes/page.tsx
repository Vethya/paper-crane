'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { PlusIcon, UploadIcon } from '@/components/ui/icons'
import { AddToClaudeCard } from '@/components/resumes/AddToClaudeCard'
import { ResumeCard } from '@/components/resumes/ResumeCard'
import { CreateResumeDialog } from '@/components/resumes/CreateResumeDialog'
import { ImportResumeDialog } from '@/components/resumes/ImportResumeDialog'
import { ResumeFileDrop } from '@/components/resumes/ResumeFileDrop'
import { useQuery } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { resumesQuery, tagsQuery, type ResumeListItem } from '@/lib/queries'
import { CardSkeletons } from '@/components/library/CardSkeletons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { SearchField } from '@/components/ui/search-field'

const EMPTY_RESUMES: ResumeListItem[] = []

export default function ResumesPage() {
  const account = useQueryAccount()
  const resumeRequest = useQuery(resumesQuery(account))
  const tagRequest = useQuery(tagsQuery(account))
  const resumes = resumeRequest.data ?? EMPTY_RESUMES
  const tagMap = Object.fromEntries(
    (tagRequest.data ?? []).map((tag) => [tag.name, tag])
  )
  const loading = resumeRequest.isPending
  const error = !resumeRequest.data ? resumeRequest.error?.message : null
  const [query, setQuery] = useState('')
  // Coming from another page, the list is ready and slides in. On a first load
  // it replaces the skeletons, so it only fades.
  const [ready] = useState(!!resumeRequest.data)
  const [droppedFile, setDroppedFile] = useState<File | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const clearDroppedFile = useCallback(() => setDroppedFile(null), [])

  const visibleResumes = useMemo(() => {
    const term = query.trim().toLowerCase()
    return resumes.filter((resume) =>
      [resume.title, ...(resume.tags ?? [])].some((text) =>
        text.toLowerCase().includes(term)
      )
    )
  }, [resumes, query])

  return (
    <>
      {account && <ResumeFileDrop onFile={setDroppedFile} />}
      <div className="has-[[data-corner-card]]:pb-96">
        <div className="mb-[18px] flex flex-wrap items-center justify-between gap-2.5">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[1.75rem] font-bold leading-tight tracking-tight text-white focus:outline-none sm:text-2xl"
          >
            Resumes
          </h1>
          <div className="flex gap-2">
            <ImportResumeDialog
              droppedFile={droppedFile}
              onDroppedFileHandled={clearDroppedFile}
            >
              <Button variant="secondary">
                <UploadIcon />
                Import
              </Button>
            </ImportResumeDialog>
            <CreateResumeDialog>
              <Button>
                <PlusIcon />
                New
              </Button>
            </CreateResumeDialog>
          </div>
        </div>

        {/* Shown while loading too, so the cards do not move down after. */}
        {!error && (loading || resumes.length > 0) && (
          <SearchField
            placeholder="Search by name or tag"
            value={query}
            onChange={setQuery}
            className="mb-[19px]"
          />
        )}

        {tagRequest.isError && (
          <p role="status" className="mb-4 text-sm text-slate-400">
            Unable to refresh tags.{' '}
            <button
              className="underline"
              onClick={() => void tagRequest.refetch()}
            >
              Retry
            </button>
          </p>
        )}
        {resumeRequest.isError && resumeRequest.data && (
          <p role="status" className="mb-4 text-sm text-slate-400">
            Unable to refresh resumes.{' '}
            <button
              className="underline"
              onClick={() => void resumeRequest.refetch()}
            >
              Retry
            </button>
          </p>
        )}
        {loading && <CardSkeletons label="Loading resumes" preview />}

        {error && (
          <div className="rounded-app-card bg-red-500/10 px-5 py-4 text-sm text-red-400">
            {error}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void resumeRequest.refetch()}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && resumes.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-app-card bg-app-surfaceElevated py-24 text-center">
            <p className="mb-4 text-slate-400">
              You haven&apos;t created any resumes yet.
            </p>
            <CreateResumeDialog>
              <Button>
                <PlusIcon />
                Create your first resume
              </Button>
            </CreateResumeDialog>
          </div>
        )}

        {!loading &&
          !error &&
          resumes.length > 0 &&
          visibleResumes.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
              <p className="text-sm text-slate-400">
                No resumes match your search.
              </p>
              <Button
                type="button"
                onClick={() => setQuery('')}
                variant="secondary"
                size="sm"
              >
                Clear search
              </Button>
            </div>
          )}

        {!loading && !error && visibleResumes.length > 0 && (
          <div
            className={cn(
              'grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4',
              ready ? 'stagger-children' : 'duration-300 animate-in fade-in-0'
            )}
          >
            {visibleResumes.map((resume) => (
              <ResumeCard
                key={resume._id}
                id={resume._id}
                title={resume.title}
                tags={resume.tags}
                tagMap={tagMap}
                updatedAt={resume.updatedAt}
                preview={resume.preview}
              />
            ))}
          </div>
        )}

        <AddToClaudeCard
          show={!loading && !error && resumes.length > 0}
          // The card can be closed anywhere on the page, so do not jump up.
          onHide={() => headingRef.current?.focus({ preventScroll: true })}
        />
      </div>
    </>
  )
}
