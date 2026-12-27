'use client'

import { CloseIcon, HistoryIcon, NewChatIcon } from '@/components/ui/icons'

interface AgentOverlayHeaderProps {
  onClose: () => void
  onHistoryClick: () => void
  onNewChat: () => void
}

export function AgentOverlayHeader({
  onClose,
  onHistoryClick,
  onNewChat
}: AgentOverlayHeaderProps) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between px-4">
      <button
        onClick={onHistoryClick}
        className="flex items-center gap-2 rounded-app-button px-3 py-1.5 text-sm font-medium text-slate-400 transition hover:bg-app-control hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HistoryIcon className="h-4 w-4" />
        History
      </button>

      <div className="flex items-center gap-1">
        <button
          onClick={onNewChat}
          className="rounded-app-button p-2 text-slate-400 transition hover:bg-app-control hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="New chat"
        >
          <NewChatIcon className="h-4 w-4" />
        </button>
        <button
          onClick={onClose}
          className="rounded-app-button p-2 text-slate-400 transition hover:bg-app-control hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Close agent"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
