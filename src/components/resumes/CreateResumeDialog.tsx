'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { queryKeys } from '@/lib/queries'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LoadingLabel } from '@/components/ui/loading-label'
import { toast } from '@/components/ui/sonner'
import { errorMessage } from '@/lib/errorMessage'

interface CreateResumeDialogProps {
  children: React.ReactNode
}

export function CreateResumeDialog({ children }: CreateResumeDialogProps) {
  const router = useRouter()
  const client = useQueryClient()
  const account = useQueryAccount()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate() {
    if (!title.trim()) {
      setError('Please enter a title.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error ?? 'Failed to create resume')
      }
      const { _id } = await res.json()
      void client.invalidateQueries({ queryKey: queryKeys.resumes(account) })
      setOpen(false)
      router.push(`/generator?id=${_id}`)
    } catch (err) {
      toast.error(errorMessage(err, 'Something went wrong'))
    } finally {
      setLoading(false)
    }
  }

  function handleOpenChange(next: boolean) {
    if (!loading) {
      setOpen(next)
      if (!next) {
        setTitle('')
        setError(null)
      }
    }
  }

  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {children}
      </span>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="border-app-border bg-app-surface text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">New Resume</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="resume-title" className="text-slate-300 text-sm">
              Title
            </Label>
            <Input
              id="resume-title"
              placeholder="e.g. Software Engineer – Google"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              disabled={loading}
              autoFocus
              className="border-app-controlBorder bg-app-control text-slate-100 placeholder:text-slate-500 focus-visible:border-app-borderStrong focus-visible:ring-ring/30"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 bg-transparent border-t-0 -mx-0 -mb-0 pt-2">
            <button
              onClick={() => handleOpenChange(false)}
              disabled={loading}
              className="rounded-app-button border border-app-controlBorder bg-app-control px-4 py-2 text-sm text-white transition hover:bg-app-controlHover disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={loading || !title.trim()}
              aria-busy={loading}
              className="rounded-app-button border border-white/90 bg-white px-4 py-2 text-sm font-medium text-app-background transition hover:bg-app-primaryHover disabled:opacity-50"
            >
              <LoadingLabel loading={loading}>Create</LoadingLabel>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
