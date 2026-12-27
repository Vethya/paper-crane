'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { queryKeys } from '@/lib/queries'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UploadIcon } from '@/components/ui/icons'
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

const JSON_FILE = /\.json$/i

interface ImportResumeDialogProps {
  children: React.ReactNode
  // A file dropped somewhere else on the page. The dialog opens and loads it,
  // then calls onDroppedFileHandled so the parent can clear it.
  droppedFile?: File | null
  onDroppedFileHandled?: () => void
}

export function ImportResumeDialog({
  children,
  droppedFile,
  onDroppedFileHandled
}: ImportResumeDialogProps) {
  const router = useRouter()
  const client = useQueryClient()
  const account = useQueryAccount()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  // Whether the user typed the title. Until then, each loaded file renames it.
  const [titleEdited, setTitleEdited] = useState(false)
  const [parsedContent, setParsedContent] = useState<object | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [openingGenerator, setOpeningGenerator] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isBusy = loading || openingGenerator

  function reset() {
    setTitle('')
    setTitleEdited(false)
    setParsedContent(null)
    setFileName(null)
    setDragging(false)
    setOpeningGenerator(false)
    setError(null)
  }

  function handleOpenChange(next: boolean) {
    if (!isBusy) {
      setOpen(next)
      if (!next) reset()
    }
  }

  function processFile(file: File) {
    if (!JSON_FILE.test(file.name)) {
      setError('Please select a .json file.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string)
        setParsedContent(parsed)
        setFileName(file.name)
        setError(null)
        // Pre-fill the title from the file name, unless the user typed one.
        const name = file.name.replace(JSON_FILE, '').trim()
        if (name && !titleEdited) setTitle(name)
      } catch {
        setError('Invalid JSON file.')
        setParsedContent(null)
        setFileName(null)
      }
    }
    reader.readAsText(file)
  }

  const processFileRef = useRef(processFile)
  useEffect(() => {
    processFileRef.current = processFile
  })

  useEffect(() => {
    if (!droppedFile) return
    onDroppedFileHandled?.()
    if (isBusy) return
    setOpen(true)
    processFileRef.current(droppedFile)
  }, [droppedFile, onDroppedFileHandled, isBusy])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) processFile(file)
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }

  async function handleImport() {
    if (!parsedContent || !title.trim()) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), content: parsedContent })
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error ?? 'Failed to import resume')
      }
      const { _id } = await res.json()
      void client.invalidateQueries({ queryKey: queryKeys.resumes(account) })
      setOpeningGenerator(true)
      router.push(`/generator?id=${_id}`)
    } catch (err) {
      toast.error(errorMessage(err, 'Something went wrong'))
    } finally {
      setLoading(false)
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
            <DialogTitle className="text-white">Import Resume</DialogTitle>
          </DialogHeader>

          <div className="flex min-w-0 flex-col gap-4 py-2">
            {/* Drop zone */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              disabled={isBusy}
              className={[
                'flex w-full min-w-0 flex-col items-center justify-center gap-2 rounded-app-card border-2 border-dashed px-6 py-10 text-center transition',
                isBusy ? 'cursor-wait opacity-70' : '',
                dragging
                  ? 'border-app-borderStrong bg-app-hover text-slate-200'
                  : parsedContent
                    ? 'border-green-500/50 bg-green-500/5 text-slate-300'
                    : 'border-app-controlBorder bg-app-control text-slate-300 hover:border-app-borderStrong hover:bg-app-controlHover hover:text-white'
              ].join(' ')}
            >
              <UploadIcon
                size={22}
                className={parsedContent ? 'text-green-400' : undefined}
              />
              {parsedContent ? (
                <span
                  className="flex w-full min-w-0 justify-center text-sm"
                  title={fileName ?? undefined}
                >
                  <span className="truncate font-medium text-green-400">
                    {fileName}
                  </span>
                  <span className="ml-1 shrink-0 text-slate-500">loaded</span>
                </span>
              ) : (
                <span className="text-sm">
                  Drop a{' '}
                  <span className="font-medium text-slate-200">.json</span> file
                  here, or{' '}
                  <span className="font-medium text-white">browse</span>
                </span>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Title field — only shown once a file is loaded */}
            {parsedContent && (
              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="import-title"
                  className="text-slate-300 text-sm"
                >
                  Title
                </Label>
                <Input
                  id="import-title"
                  placeholder="e.g. Software Engineer – Google"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value)
                    setTitleEdited(true)
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleImport()}
                  disabled={isBusy}
                  autoFocus
                  className="border-app-controlBorder bg-app-control text-slate-100 placeholder:text-slate-500 focus-visible:border-app-borderStrong focus-visible:ring-ring/30"
                />
              </div>
            )}

            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 bg-transparent border-t-0 pt-2">
            <button
              onClick={() => handleOpenChange(false)}
              disabled={isBusy}
              className="rounded-app-button border border-app-controlBorder bg-app-control px-4 py-2 text-sm text-white transition hover:bg-app-controlHover disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              disabled={isBusy || !parsedContent || !title.trim()}
              aria-busy={isBusy}
              className="inline-flex items-center justify-center gap-2 rounded-app-button border border-white/90 bg-white px-4 py-2 text-sm font-medium text-app-background transition hover:bg-app-primaryHover disabled:opacity-50"
            >
              <LoadingLabel loading={isBusy}>Import</LoadingLabel>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
