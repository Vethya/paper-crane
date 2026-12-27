import { HTMLAttributes, useSyncExternalStore } from 'react'
import clsx from 'clsx'

// Whether something is being dragged anywhere on the page. The drop zone
// overlaps the item above it, so it only takes pointer events during a drag;
// otherwise it would block clicks on that item's bottom edge.
// It always listens, since a drag can start before any drop zone is on screen.
let dragging = false
const listeners = new Set<() => void>()

if (typeof document !== 'undefined') {
  for (const type of ['dragstart', 'dragend', 'drop']) {
    document.addEventListener(type, () => {
      dragging = type === 'dragstart'
      listeners.forEach((listener) => listener())
    })
  }
}

function subscribeToDrag(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
function useIsDragging() {
  return useSyncExternalStore(
    subscribeToDrag,
    () => dragging,
    () => false
  )
}

type FormItemDropZoneSize = 'normal' | 'spacious' | 'empty'

type FormItemDropZoneProps = {
  active: boolean
  size?: FormItemDropZoneSize
} & HTMLAttributes<HTMLDivElement>

export function FormItemDropZone({
  active,
  size = 'normal',
  ...props
}: FormItemDropZoneProps) {
  const isDragging = useIsDragging()

  if (size === 'empty') {
    return (
      <div {...props} className={clsx(isDragging && 'min-h-24')}>
        <DropSlot active={active} />
      </div>
    )
  }

  return (
    <div className="relative min-h-2.5">
      <DropSlot active={active} />
      <div
        {...props}
        className={clsx(
          'absolute inset-x-0 z-10',
          !isDragging && 'pointer-events-none',
          size === 'spacious' ? '-bottom-6 -top-10' : '-bottom-5 -top-6'
        )}
      />
    </div>
  )
}

// The gap that opens where the component will land. Drags pass through it: as
// their target it would end the hover that opened it.
function DropSlot({ active }: { active: boolean }) {
  return (
    <div
      className={clsx(
        'pointer-events-none grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-smooth motion-reduce:transition-none',
        active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      )}
    >
      <div className="min-h-0 overflow-hidden" aria-hidden={!active}>
        <div className="my-2.5 flex h-[3.375rem] items-center justify-center rounded-app-card bg-app-control text-[0.8125rem] font-semibold text-slate-400">
          Drop to add
        </div>
      </div>
    </div>
  )
}
