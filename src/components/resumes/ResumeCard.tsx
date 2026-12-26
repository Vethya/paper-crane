'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { queryKeys, type ResumeListItem } from '@/lib/queries'
import { toast } from '@/components/ui/sonner'

import { useState } from 'react'
import Link from 'next/link'
import { MoreIcon, TrashIcon } from '@/components/ui/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { tagColorMap, type TagColor } from '@/lib/tagColors'
import type { ResumePreview } from '@/lib/resumePreview'
import { ResumeThumbnail } from './ResumeThumbnail'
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
  tags,
  tagMap,
  updatedAt,
  preview,
  onDelete
}: ResumeCardProps) {
  const client = useQueryClient()
  const account = useQueryAccount()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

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

  return (
    <>
      <Link
        href={`/generator?id=${id}`}
        className="group relative flex flex-col gap-3 overflow-hidden rounded-app-card border border-app-border bg-app-surface p-4 transition-colors hover:border-app-controlBorder hover:bg-app-surfaceElevated"
      >
        <ResumeThumbnail preview={preview} />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex min-h-7 items-center">
              {/* overflow-wrap: anywhere breaks names with no spaces, like
                  file names, so they wrap and clamp instead of overflowing. */}
              <span
                title={title}
                className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-white [overflow-wrap:anywhere]"
              >
                {title}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Edited{' '}
              <time
                dateTime={updatedAt}
                title={new Date(updatedAt).toLocaleString()}
              >
                {timeAgo(updatedAt)}
              </time>
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
                disabled={deleting}
                aria-label={`Actions for ${title}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-app-button text-slate-400 opacity-0 transition hover:bg-app-controlHover hover:text-white focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:bg-app-controlHover data-[state=open]:text-white data-[state=open]:opacity-100"
              >
                <MoreIcon size={15} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
              }}
              className="min-w-[130px]"
            >
              <DropdownMenuItem
                onClick={() => setConfirmOpen(true)}
                destructive
              >
                <TrashIcon size={13} />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {tags && tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => {
              const color = tagMap?.[tag]?.color ?? 'gray'
              const { badgeBg, badgeText } = tagColorMap[color]
              return (
                <span
                  key={tag}
                  className="rounded-full px-2.5 py-0.5 text-xs"
                  style={{ backgroundColor: badgeBg, color: badgeText }}
                >
                  {tag}
                </span>
              )
            })}
          </div>
        )}
      </Link>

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
