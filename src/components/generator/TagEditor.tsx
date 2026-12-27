'use client'

import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import type { TagItem } from '@/lib/queries'
import { refreshTags } from '@/lib/tagCache'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { TAG_COLORS, TagColor, tagColorMap } from '@/lib/tagColors'
import { LoadingLabel } from '@/components/ui/loading-label'
import { toast } from '@/components/ui/sonner'

interface TagEditorProps {
  tag?: TagItem // Missing for a new tag.
  initialName?: string
  // Saved or deleted.
  onBack: () => void
  onCancel: () => void
  // True while saving or confirming, when the popup must stay open.
  onLockChange?: (locked: boolean) => void
  // True while leaving would lose a changed name or color.
  onDirtyChange?: (dirty: boolean) => void
  onCreated?: (tag: TagItem) => void
  onUpdated?: (tag: TagItem) => void
  onDeleted?: (tagId: string) => void
}

export function TagEditor({
  tag,
  initialName = '',
  onBack,
  onCancel,
  onLockChange,
  onDirtyChange,
  onCreated,
  onUpdated,
  onDeleted
}: TagEditorProps) {
  const client = useQueryClient()
  const account = useQueryAccount()
  const savedName = tag?.name ?? initialName
  const savedColor = tag?.color ?? 'blue'
  const [name, setName] = useState(savedName)
  const [color, setColor] = useState<TagColor>(savedColor)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const deleted = useRef(false)

  const locked = saving || confirming
  useEffect(() => {
    onLockChange?.(locked)
    return () => onLockChange?.(false)
  }, [locked, onLockChange])

  const dirty = name.trim() !== savedName.trim() || color !== savedColor
  useEffect(() => {
    onDirtyChange?.(dirty)
    return () => onDirtyChange?.(false)
  }, [dirty, onDirtyChange])

  async function handleSave() {
    if (!name.trim() || saving) return
    setSaving(true)
    try {
      let update: (tags: TagItem[]) => TagItem[]
      if (tag) {
        const res = await fetch(`/api/tags/${tag._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), color })
        })
        if (!res.ok) throw new Error()
        const updated = await res.json()
        onUpdated?.(updated)
        update = (tags) =>
          tags.map((t) => (t._id === updated._id ? updated : t))
      } else {
        const res = await fetch('/api/tags', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), color })
        })
        if (!res.ok) throw new Error()
        const created = await res.json()
        onCreated?.(created)
        update = (tags) => [...tags, created]
      }
      await refreshTags(client, account, !!tag, update)
      onBack()
    } catch {
      toast.error('Unable to save tag. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!tag) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/tags/${tag._id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      onDeleted?.(tag._id)
      const id = tag._id
      await refreshTags(client, account, true, (tags) =>
        tags.filter((t) => t._id !== id)
      )
      deleted.current = true
      setConfirming(false)
    } catch {
      toast.error('Unable to delete tag. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="duration-200 ease-smooth animate-in fade-in-0 slide-in-from-right-2 motion-reduce:animate-none">
      <div className="-ml-[5px] -mt-[3px] mb-2.5 flex items-center gap-[5px] text-[0.90625rem] font-bold text-white">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Back to tags"
          disabled={saving}
          onClick={onCancel}
        >
          <ChevronLeftIcon />
        </Button>
        {tag ? 'Edit tag' : 'New tag'}
      </div>

      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSave()
        }}
        aria-label="Tag name"
        placeholder="Tag name"
        autoFocus
      />

      <div
        role="group"
        aria-label="Color"
        className="mb-3.5 mt-[13px] grid grid-cols-8 gap-[7px]"
      >
        {TAG_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            style={{ backgroundColor: tagColorMap[c].hex }}
            className={cn(
              'aspect-square rounded-full ring-offset-popover transition-shadow duration-200 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[5px] focus-visible:outline-ring',
              color === c && 'ring-1 ring-white ring-offset-[3px]'
            )}
          />
        ))}
      </div>

      <div className="flex gap-2">
        {tag && (
          <Button
            type="button"
            variant="secondary"
            className="text-red-400"
            disabled={saving}
            onClick={() => setConfirming(true)}
          >
            Delete
          </Button>
        )}
        <Button
          type="button"
          className="flex-1"
          disabled={saving || !name.trim()}
          aria-busy={saving}
          onClick={handleSave}
        >
          <LoadingLabel loading={saving}>
            {tag ? 'Save' : 'Create'}
          </LoadingLabel>
        </Button>
      </div>

      {tag && (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`Delete “${tag.name}”?`}
          description="It will be removed from every resume that uses it."
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={handleDelete}
          onCloseAutoFocus={(event) => {
            if (!deleted.current) return
            event.preventDefault()
            onBack()
          }}
        />
      )}
    </div>
  )
}
