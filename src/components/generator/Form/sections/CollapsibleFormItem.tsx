import { DragEvent, ReactNode, useRef } from 'react'
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  MoveDown,
  MoveUp,
  Trash2
} from 'lucide-react'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'
import { SortableHandle, useSortableItem } from '@/components/ui/sortable-list'

interface CollapsibleFormItemProps {
  children: ReactNode
  className?: string
  footer?: ReactNode
  isExpanded: boolean
  onToggle: () => void
  onRemove?: () => void
  onDragStart?: (event: DragEvent<HTMLButtonElement>) => void
  // Shows a pointer drag grip. The item must sit in a SortableItem.
  sortable?: boolean
  onMoveDown?: () => void
  onMoveUp?: () => void
  removeDisabled?: boolean
  removeLabel?: string
  summary: ReactNode
}

export function CollapsibleFormItem({
  children,
  className,
  footer,
  isExpanded,
  onToggle,
  onDragStart,
  sortable = false,
  onMoveDown,
  onMoveUp,
  onRemove,
  removeDisabled = false,
  removeLabel = 'Remove item',
  summary
}: CollapsibleFormItemProps) {
  const Icon = isExpanded ? ChevronUp : ChevronDown
  const headerRef = useRef<HTMLDivElement>(null)
  const { dragging } = useSortableItem()

  return (
    <div
      className={twMerge(
        clsx(
          'group/item -mx-1.5 mb-2 max-w-none overflow-hidden rounded-app-card border border-app-border bg-app-surface transition-[border-color,box-shadow] duration-200 hover:border-app-controlBorder sm:-mx-3',
          // Lifted while dragged. The item's wrapper also holds the drop
          // zone above it, so the card draws the lift itself.
          dragging &&
            'border-emerald-400/55 shadow-[0_28px_60px_-18px_rgba(0,0,0,0.75),0_0_28px_-6px_rgba(52,211,153,0.35)] hover:border-emerald-400/55',
          className
        )
      )}
    >
      <div
        ref={headerRef}
        className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto_auto_auto] items-center gap-1 px-1.5 py-2.5 transition-colors hover:bg-app-hover sm:px-2"
      >
        {sortable ? (
          <SortableHandle label="Drag to reorder" className="h-7 w-6" />
        ) : onDragStart ? (
          <button
            type="button"
            draggable
            onDragStart={(event) => {
              if (headerRef.current) {
                const rect = headerRef.current.getBoundingClientRect()
                event.dataTransfer.setDragImage(
                  headerRef.current,
                  event.clientX - rect.left,
                  event.clientY - rect.top
                )
              }
              onDragStart?.(event)
            }}
            aria-label="Drag to reorder"
            className="flex h-7 w-6 shrink-0 cursor-grab items-center justify-center rounded-app-button text-slate-500 transition hover:bg-app-control hover:text-white active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <span className="hidden" />
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className="block w-full min-w-0 overflow-hidden text-left focus:outline-none"
        >
          {summary}
        </button>
        {onMoveUp && (
          <button
            type="button"
            onClick={onMoveUp}
            aria-label="Move item up"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-app-button text-slate-500 opacity-0 transition hover:bg-app-control hover:text-white focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover/item:opacity-100"
          >
            <MoveUp className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {onMoveDown && (
          <button
            type="button"
            onClick={onMoveDown}
            aria-label="Move item down"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-app-button text-slate-500 opacity-0 transition hover:bg-app-control hover:text-white focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover/item:opacity-100"
          >
            <MoveDown className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={removeDisabled}
            aria-label={removeLabel}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-app-button text-slate-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-400 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-red-400/60 group-hover/item:opacity-100 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={isExpanded ? 'Collapse item' : 'Expand item'}
          aria-expanded={isExpanded}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-app-button text-slate-400 transition hover:bg-app-control hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          isExpanded
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="min-w-0 border-t border-app-border px-1.5 pb-4 pt-4 sm:px-3">
            {children}
          </div>
        </div>
      </div>
      {footer && <div className="px-1.5 pb-3 sm:px-3">{footer}</div>}
    </div>
  )
}

export function CollapsibleFormItemSummary({
  title,
  detail
}: {
  title: string
  detail?: string
}) {
  return (
    <span className="block w-full min-w-0 overflow-hidden">
      <span className="block w-full min-w-0 truncate text-sm font-medium text-white">
        {title}
      </span>
      {detail && (
        <span className="mt-0.5 block w-full min-w-0 truncate text-xs text-slate-400">
          {detail}
        </span>
      )}
    </span>
  )
}
