import type { KeyboardEvent, Ref } from 'react'
import { CheckIcon, EditIcon } from '@/components/ui/icons'
import type { TagItem } from '@/lib/queries'
import { tagColorMap } from '@/lib/tagColors'
import { cn } from '@/lib/utils'

interface TagOptionProps {
  tag: TagItem
  attached: boolean
  tabIndex: number
  buttonRef: Ref<HTMLButtonElement>
  onFocus: () => void
  onToggle: () => void
  onEdit: () => void
  onKeyDown: (event: KeyboardEvent) => void
}

export function TagOption({
  tag,
  attached,
  tabIndex,
  buttonRef,
  onFocus,
  onToggle,
  onEdit,
  onKeyDown
}: TagOptionProps) {
  return (
    <div className="group relative min-w-0">
      <button
        type="button"
        role="checkbox"
        aria-checked={attached}
        title={tag.name}
        ref={buttonRef}
        tabIndex={tabIndex}
        onFocus={onFocus}
        onClick={onToggle}
        onKeyDown={onKeyDown}
        className="flex w-full flex-col items-center gap-1.5 rounded-app-button px-0.5 py-[7px] text-[0.8125rem] font-semibold text-white transition-colors duration-200 hover:bg-app-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:text-xs"
      >
        <span
          className={cn(
            'grid size-[2.875rem] place-items-center rounded-full text-[#111] ring-offset-popover transition-shadow duration-200 sm:size-[2.3125rem]',
            attached && 'ring-1 ring-white ring-offset-[3px]'
          )}
          style={{ backgroundColor: tagColorMap[tag.color].hex }}
        >
          {attached && (
            <CheckIcon
              size={17}
              className="duration-200 ease-smooth animate-in zoom-in-50 motion-reduce:animate-none"
            />
          )}
        </span>
        <span className="max-w-full truncate">{tag.name}</span>
      </button>
      <button
        type="button"
        aria-label={`Edit tag ${tag.name}`}
        tabIndex={tabIndex}
        onClick={onEdit}
        className="absolute right-0.5 top-0 grid size-[1.3125rem] place-items-center rounded-full bg-white text-app-background transition-opacity duration-150 focus:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
      >
        <EditIcon size={12} weight="fill" />
      </button>
    </div>
  )
}
