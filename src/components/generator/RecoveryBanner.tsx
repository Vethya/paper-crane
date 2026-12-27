'use client'

import { Button } from '@/components/ui/button'
import type { Recovery } from '@/lib/draftRecovery'

interface RecoveryBannerProps {
  recovery: Recovery
  onRestore: () => void
  onDiscard: () => void
}

export function RecoveryBanner({
  recovery,
  onRestore,
  onDiscard
}: RecoveryBannerProps) {
  const time = new Date(recovery.savedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  })

  return (
    <div
      role="status"
      className="mx-4 mt-6 rounded-app-card bg-[rgb(var(--review-bg))] p-4 text-sm sm:mx-[1.375rem]"
    >
      <p className="review-accent-text font-semibold">
        You have unsaved changes from {time}.
      </p>
      {recovery.serverIsNewer && (
        <p className="review-reason mt-1">
          This resume was saved after that, possibly on another device.
          Restoring replaces the saved version.
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button type="button" size="sm" onClick={onRestore}>
          Restore
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </div>
  )
}
