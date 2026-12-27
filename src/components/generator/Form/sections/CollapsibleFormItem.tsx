import { ReactNode } from 'react'
import { ChevronDownIcon, TrashIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { SortableHandle, SortableLift } from '@/components/ui/sortable-list'

interface CollapsibleFormItemProps {
  children: ReactNode
  className?: string
  footer?: ReactNode
  isExpanded: boolean
  onToggle: () => void
  onRemove?: () => void
  // Shows a pointer drag grip. The item must sit in a SortableItem.
  sortable?: boolean
  removeDisabled?: boolean
  removeLabel?: string
  summary: ReactNode
}

// Only the card lifts while dragged, not the drop zone above it.
export function CollapsibleFormItem(props: CollapsibleFormItemProps) {
  return (
    <SortableLift className="rounded-app-card">
      <FormItemCard {...props} />
    </SortableLift>
  )
}

function FormItemCard({
  children,
  className,
  footer,
  isExpanded,
  onToggle,
  sortable = false,
  onRemove,
  removeDisabled = false,
  removeLabel = 'Remove item',
  summary
}: CollapsibleFormItemProps) {
  return (
    <div
      className={cn(
        'light-fields group/item overflow-hidden rounded-app-card bg-app-surfaceElevated',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-[5px] py-[11px] pl-2 pr-[11px]">
        {sortable && <SortableHandle label="Drag to reorder" />}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isExpanded}
          className={cn(
            'min-w-0 flex-1 rounded-app-small text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            !sortable && 'pl-1.5'
          )}
        >
          {summary}
        </button>
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            disabled={removeDisabled}
            aria-label={removeLabel}
            className="hover:text-red-400 focus-visible:opacity-100 group-hover/item:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
          >
            <TrashIcon />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggle}
          aria-label={isExpanded ? 'Collapse item' : 'Expand item'}
          aria-expanded={isExpanded}
        >
          <ChevronDownIcon
            className={cn(
              'transition-transform duration-300 ease-smooth motion-reduce:transition-none',
              isExpanded && 'rotate-180'
            )}
          />
        </Button>
      </div>
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-300 ease-smooth motion-reduce:transition-none',
          isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        {/* Hidden once closed, so Tab skips the fields. It shows at once on
            opening, so a field can take the focus right away. */}
        <div
          className={cn(
            'min-h-0 overflow-hidden',
            !isExpanded && 'invisible transition-[visibility] duration-300'
          )}
        >
          <div className="min-w-0 px-3.5 pb-4 pt-[7px]">{children}</div>
        </div>
      </div>
      {footer && <div className="px-3.5 pb-3.5">{footer}</div>}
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
      <span className="block w-full min-w-0 truncate text-base font-semibold tracking-tight text-white sm:text-[0.90625rem] sm:leading-5">
        {title}
      </span>
      {detail && (
        <span className="block w-full min-w-0 truncate text-sm text-slate-400 sm:text-[0.8125rem] sm:leading-[1.125rem]">
          {detail}
        </span>
      )}
    </span>
  )
}
