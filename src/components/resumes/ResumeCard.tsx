'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { queryKeys, type ResumeListItem } from '@/lib/queries'
import { toast } from '@/components/ui/sonner'

import { useState } from 'react'
import Link from 'next/link'
import { CopyIcon, MoreIcon, TrashIcon } from '@/components/ui/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { tagColorMap, type TagColor } from '@/lib/tagColors'
import type { ResumePreview } from '@/lib/resumePreview'
import { ResumeThumbnail } from './ResumeThumbnail'
import { TagStrip } from './TagStrip'
import { Button } from '@/components/ui/button'
import { LoadingLabel } from '@/components/ui/loading-label'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface TagItem {
  _id: string
  name: string
  color: TagColor
}

interface ResumeCardProps {
  id: string
  title: string
  tags?: string[]
  tagMap?: Record<string, TagItem>
  updatedAt: string
  preview?: ResumePreview
  onDelete?: (id: string) => void
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString(undefined, {
    dateStyle: 'medium'
  })
}

export function ResumeCard({
  id,
  title,
  tags: savedTags = [],
  tagMap,
  updatedAt,
  preview,
  onDelete
}: ResumeCardProps) {
  const client = useQueryClient()
  const account = useQueryAccount()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  // The copy lands first in the list, since the list is sorted by last edit.
  async function handleDuplicate() {
    setDuplicating(true)
    try {
      const response = await fetch(`/api/resumes/${id}/duplicate`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Unable to duplicate resume')
      await client.invalidateQueries({ queryKey: queryKeys.resumes(account) })
      toast.success('Resume duplicated.')
    } catch {
      toast.error('Unable to duplicate resume. Please try again.')
    } finally {
      setDuplicating(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      const response = await fetch(`/api/resumes/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Unable to delete resume')
      await client.cancelQueries({ queryKey: queryKeys.resumes(account) })
      client.setQueryData<ResumeListItem[]>(
        queryKeys.resumes(account),
        (items) => items?.filter((item) => item._id !== id)
      )
      client.removeQueries({
        queryKey: queryKeys.resume(account, id),
        exact: true
      })
      onDelete?.(id)
      setConfirmOpen(false)
    } catch {
      toast.error('Unable to delete resume. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  // Renaming a tag can leave the same name on a resume twice.
  const tags = [...new Set(savedTags)]
  const href = `/generator?id=${id}`

  return (
    <>
      <article className="group/card">
        {/* This box moves, not the article: a card that lifted off the pointer
            would lose the hover and drop again. */}
        <div className="relative h-full overflow-hidden rounded-app-card after:pointer-events-none after:absolute after:inset-0 after:z-[3] after:rounded-app-card after:ring-inset after:ring-ring has-[a:focus-visible]:after:ring-2 bg-app-surfaceElevated transition-[transform,box-shadow] duration-500 ease-spring motion-safe:group-hover/card:-translate-y-1 group-hover/card:shadow-[0_18px_32px_-18px_rgb(0_0_0/0.55)] motion-safe:active:scale-[0.98]">
          {tags.length > 0 && (
            <TagStrip
              href={href}
              tags={tags.map((name) => ({
                name,
                color: tagColorMap[tagMap?.[name]?.color ?? 'gray'].hex
              }))}
            />
          )}
          <ResumeThumbnail preview={preview} />
          <div className="flex items-start justify-between gap-2 px-4 pb-[34px] pt-[13px]">
            <div className="min-w-0">
              {/* The link covers the whole card. overflow-wrap: anywhere breaks
                names with no spaces, so they clamp instead of overflowing. */}
              <Link
                href={href}
                title={title}
                className="line-clamp-2 text-lg font-semibold leading-[1.375rem] tracking-tight text-white [overflow-wrap:anywhere] after:absolute after:inset-0 after:z-[1] focus-visible:outline-none sm:text-base sm:leading-5"
              >
                {title}
                {tags.length > 0 && (
                  <span className="sr-only">, tags: {tags.join(', ')}</span>
                )}
              </Link>
              <p className="mt-1 text-sm leading-5 text-slate-400 sm:text-[0.8125rem]">
                Edited{' '}
                <time
                  dateTime={updatedAt}
                  title={new Date(updatedAt).toLocaleString()}
                >
                  {timeAgo(updatedAt)}
                </time>
              </p>
            </div>

            {/* While duplicating, the button stays enabled but opens nothing. A
                disabled button could not take the focus back from the menu. */}
            <DropdownMenu
              open={menuOpen}
              onOpenChange={(open) => setMenuOpen(open && !duplicating)}
            >
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={deleting}
                  aria-disabled={duplicating}
                  aria-busy={duplicating}
                  aria-label={`Actions for ${title}`}
                  className="relative z-[3] -mr-[7px] -mt-1.5 aria-busy:opacity-100 focus-visible:opacity-100 group-focus-within/card:opacity-100 group-hover/card:opacity-100 data-[state=open]:bg-app-control data-[state=open]:opacity-100 [@media(hover:hover)]:opacity-0"
                >
                  <LoadingLabel loading={duplicating}>
                    <MoreIcon />
                  </LoadingLabel>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleDuplicate}>
                  <CopyIcon />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setConfirmOpen(true)}
                  destructive
                >
                  <TrashIcon />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </article>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete resume?"
        description={
          <>
            &ldquo;{title}&rdquo; will be permanently deleted. This action
            cannot be undone.
          </>
        }
        confirmLabel="Delete"
        onConfirm={handleDelete}
        busy={deleting}
      />
    </>
  )
}
