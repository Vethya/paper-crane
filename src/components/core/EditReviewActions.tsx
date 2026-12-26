import { CheckIcon, SparkleIcon, UndoIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'

interface Props {
  reason: string
  onKeep: () => void
  onRestore: () => void
}

// Shown under a field the agent changed: why it changed, and Keep / Restore.
export function EditReviewActions({ reason, onKeep, onRestore }: Props) {
  return (
    <div className="mt-2 flex items-start gap-3">
      <p className="review-reason flex flex-1 items-start gap-1.5 text-xs leading-5">
        <SparkleIcon className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />
        {reason}
      </p>
      <div className="flex shrink-0 gap-1">
        <Button
          type="button"
          onClick={onKeep}
          title="Keep this change"
          variant="secondary"
          size="sm"
        >
          <CheckIcon className="h-3 w-3" aria-hidden="true" />
          Keep
        </Button>
        <Button
          type="button"
          onClick={onRestore}
          title="Restore the original value"
          variant="ghost"
          size="sm"
        >
          <UndoIcon className="h-3 w-3" aria-hidden="true" />
          Restore
        </Button>
      </div>
    </div>
  )
}
