'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { CloseIcon } from '@/components/ui/icons'
import { AgentHistoryItem, type SessionPreview } from './AgentHistoryItem'
import { SearchField } from '@/components/ui/search-field'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface AgentHistoryDialogProps {
  resumeId: string
  onClose: () => void
  onSelect: (id: string) => void
}

export function AgentHistoryDialog({
  resumeId,
  onClose,
  onSelect
}: AgentHistoryDialogProps) {
  const [sessions, setSessions] = useState<SessionPreview[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    async function fetchSessions() {
      try {
        const res = await fetch(`/api/agent/sessions?resumeId=${resumeId}`)
        if (!res.ok) throw new Error('Failed to fetch sessions')
        const data = (await res.json()) as SessionPreview[]
        setSessions(data)
      } catch (err) {
        console.error('[AgentHistoryDialog] Fetch error:', err)
      } finally {
        setLoading(false)
      }
    }
    void fetchSessions()
  }, [resumeId])

  const filtered = useMemo(() => {
    if (!search.trim()) return sessions
    const q = search.toLowerCase()
    return sessions.filter(
      (s) =>
        s.preview.toLowerCase().includes(q) || s.mode.toLowerCase().includes(q)
    )
  }, [sessions, search])

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingId) return
    const id = deletingId
    setDeletingId(null)
    setSessions((prev) => prev.filter((s) => s._id !== id))
    try {
      const res = await fetch(`/api/agent/sessions/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete session')
    } catch (err) {
      console.error('[AgentHistoryDialog] Delete error:', err)
      // Re-fetch to restore state on failure
      const res = await fetch(`/api/agent/sessions?resumeId=${resumeId}`)
      if (res.ok) setSessions((await res.json()) as SessionPreview[])
    }
  }, [deletingId, resumeId])

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          className="flex h-[520px] w-full max-w-[460px] flex-col rounded-app-panel bg-popover shadow-app-pop"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex h-14 shrink-0 items-center justify-between px-4">
            <span className="text-base font-semibold tracking-tight text-white">
              Chat history
            </span>
            <Button
              onClick={onClose}
              variant="ghost"
              size="icon"
              aria-label="Close history"
            >
              <CloseIcon />
            </Button>
          </div>

          {/* Search */}
          <div className="px-4 pb-3">
            <SearchField
              autoFocus
              placeholder="Search chats"
              value={search}
              onChange={setSearch}
            />
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            {loading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-app-card bg-app-control"
                  />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex h-24 items-center justify-center">
                <p className="text-sm text-slate-400">
                  {search ? 'No chats match your search' : 'No saved chats yet'}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filtered.map((s) => (
                  <AgentHistoryItem
                    key={s._id}
                    session={s}
                    onSelect={onSelect}
                    onDelete={setDeletingId}
                  />
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>

      <ConfirmDialog
        open={deletingId !== null}
        onOpenChange={(open) => !open && setDeletingId(null)}
        title="Delete chat?"
        description="This can't be undone."
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
      />
    </>
  )
}
