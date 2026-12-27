'use client'

import { CloseIcon, HistoryIcon, NewChatIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'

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
      <Button onClick={onHistoryClick} variant="ghost" size="sm">
        <HistoryIcon className="h-4 w-4" />
        History
      </Button>

      <div className="flex items-center gap-1">
        <Button
          onClick={onNewChat}
          variant="ghost"
          size="icon"
          aria-label="New chat"
        >
          <NewChatIcon className="h-4 w-4" />
        </Button>
        <Button
          onClick={onClose}
          variant="ghost"
          size="icon"
          aria-label="Close agent"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
