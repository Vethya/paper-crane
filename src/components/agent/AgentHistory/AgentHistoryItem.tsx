'use client'

import { TrashIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'
import type { AgentMode } from '../../../atoms/agentAtom'

export type SessionPreview = {
  _id: string
  mode: AgentMode
  updatedAt: string
  preview: string
}

const MODE_BADGE_STYLES: Record<AgentMode, string> = {
  Chat: 'bg-white/10 text-slate-300',
  Feedback: 'bg-[rgb(var(--review-bg))] review-accent-text',
  Tailoring: 'bg-white/10 text-slate-300'
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  const diffDays = Math.floor(
    (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
  )
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric'
  }).format(date)
}

interface AgentHistoryItemProps {
  session: SessionPreview
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}

export function AgentHistoryItem({
  session,
  onSelect,
  onDelete
}: AgentHistoryItemProps) {
  return (
    <div className="group relative">
      <button
        onClick={() => onSelect(session._id)}
        className="flex w-full flex-col gap-1.5 rounded-app-card bg-app-control px-4 py-3 text-left transition-colors hover:bg-app-controlHover focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex items-center justify-between gap-2 pr-8">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${MODE_BADGE_STYLES[session.mode]}`}
          >
            {session.mode}
          </span>
          <span className="text-xs text-slate-400">
            {formatDate(session.updatedAt)}
          </span>
        </div>
        <p className="line-clamp-2 text-sm text-slate-400">
          {session.preview || 'No messages'}
        </p>
      </button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onDelete(session._id)}
        className="absolute right-2 top-1.5 hover:bg-app-controlHover hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
        aria-label="Delete chat"
      >
        <TrashIcon />
      </Button>
    </div>
  )
}
