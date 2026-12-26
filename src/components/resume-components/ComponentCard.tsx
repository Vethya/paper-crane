'use client'

import { useRef } from 'react'
import {
  MoreIcon,
  EditIcon,
  GripIcon,
  PlusIcon,
  TrashIcon
} from '@/components/ui/icons'
import {
  getComponentSummary,
  getComponentTitle,
  type ResumeComponent
} from '@/lib/resumeComponents'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

interface ComponentCardProps {
  component: ResumeComponent
  mode: 'library' | 'panel'
  draggable?: boolean
  highlighted?: boolean
  onOpen: (component: ResumeComponent) => void
  onEdit?: (component: ResumeComponent) => void
  onDelete?: (component: ResumeComponent) => void
  onAdd?: (component: ResumeComponent) => void
  onDragStart?: (component: ResumeComponent) => void
}

export function ComponentCard({
  component,
  highlighted = false,
  mode,
  draggable = mode === 'panel',
  onOpen,
  onEdit,
  onDelete,
  onAdd,
  onDragStart
}: ComponentCardProps) {
  const pointer = useRef({ x: 0, y: 0 })
  const title = getComponentTitle(component.type, component.content)
  const { subtitle, detail, meta } = getComponentSummary(
    component.type,
    component.content
  )

  return (
    <article
      draggable={draggable}
      onPointerDown={(event) => {
        pointer.current = { x: event.clientX, y: event.clientY }
      }}
      onClick={(event) => {
        // Selecting text on the card is not a click on it.
        const moved = Math.hypot(
          event.clientX - pointer.current.x,
          event.clientY - pointer.current.y
        )
        if (event.detail && moved > 8) return
        onOpen(component)
      }}
      onDragStart={(event) => {
        if (mode !== 'panel' || !draggable) return
        onDragStart?.(component)
        event.dataTransfer.effectAllowed = 'copy'
        event.dataTransfer.setData(
          'application/x-resume-component',
          JSON.stringify({
            source: 'component-library',
            type: component.type,
            content: component.content
          })
        )
      }}
      className={cn(
        'group/card relative flex cursor-pointer flex-col rounded-app-card bg-app-surfaceElevated transition-colors hover:bg-app-control',
        mode === 'panel' ? 'p-3.5' : 'min-h-[7.875rem] p-[18px] pb-4',
        draggable && 'cursor-grab active:cursor-grabbing',
        highlighted && 'ring-2 ring-ring'
      )}
    >
      <div className="flex items-start gap-1.5">
        {mode === 'panel' && draggable && (
          <GripIcon
            size={16}
            className="mt-0.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
        )}
        <div className="min-w-0 flex-1">
          <h3>
            {/* A click bubbles up to the card. */}
            <button
              type="button"
              aria-label={`Open ${title}`}
              className="text-left text-lg font-semibold leading-[1.375rem] tracking-tight text-white [overflow-wrap:anywhere] after:pointer-events-none after:absolute after:inset-0 after:rounded-app-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring sm:text-base sm:leading-5"
            >
              {/* Safari does not clamp a button. */}
              <span className="line-clamp-2">{title}</span>
            </button>
          </h3>
          {subtitle && (
            <p className="mt-[3px] line-clamp-1 text-sm font-medium text-white">
              {subtitle}
            </p>
          )}
        </div>
        {/* Menu clicks bubble through here too, even though the menu is drawn
            outside the card. */}
        <div onClick={(event) => event.stopPropagation()}>
          {mode === 'panel' ? (
            <Button size="sm" onClick={() => onAdd?.(component)}>
              <PlusIcon />
              Add
            </Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${title}`}
                  className="-mr-2 -mt-1.5 focus-visible:opacity-100 group-focus-within/card:opacity-100 group-hover/card:opacity-100 hover:bg-app-controlHover data-[state=open]:bg-app-controlHover data-[state=open]:opacity-100 [@media(hover:hover)]:opacity-0"
                >
                  <MoreIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit?.(component)}>
                  <EditIcon />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete?.(component)}
                  destructive
                >
                  <TrashIcon />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {(detail || !(subtitle || meta)) && (
        <p className="mt-2 line-clamp-2 text-[0.8125rem] leading-5 text-slate-400">
          {detail || 'No additional details'}
        </p>
      )}
      {meta && (
        <p className="mt-auto truncate pt-[11px] text-xs text-slate-400">
          {meta}
        </p>
      )}
    </article>
  )
}
