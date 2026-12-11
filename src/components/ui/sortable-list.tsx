'use client'

import {
  createContext,
  useContext,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode
} from 'react'
import {
  motion,
  Reorder,
  useDragControls,
  useReducedMotion,
  type DragControls,
  type PanInfo
} from 'framer-motion'
import { GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'

// The other items glide out of the way with a little overshoot.
const SLIDE = {
  type: 'spring',
  stiffness: 550,
  damping: 32,
  mass: 0.9
} as const
// --app-foreground is white in the dark theme and navy in the light theme, so
// the ring and glow stay visible in both.
const LIFT = {
  scale: 1.035,
  rotate: -0.6,
  boxShadow:
    '0 28px 60px -18px rgba(0,0,0,0.75), 0 0 0 1px rgb(var(--app-foreground) / 0.55), 0 0 28px -6px rgb(var(--app-foreground) / 0.35)'
}
const REST = {
  scale: 1,
  rotate: 0,
  boxShadow:
    '0 0 0 0 rgba(0,0,0,0), 0 0 0 0 rgb(var(--app-foreground) / 0), 0 0 0 0 rgb(var(--app-foreground) / 0)'
}

const LIFT_SPRING = { type: 'spring', stiffness: 420, damping: 26 } as const

interface SortableItemContext {
  controls: DragControls
  dragging: boolean
  disabled: boolean
}

const ItemContext = createContext<SortableItemContext | null>(null)

// Lifts its content while the item around it is dragged. For items where only
// a part should lift, such as a card with a drop zone above it.
export function SortableLift({
  className,
  children
}: {
  className?: string
  children: ReactNode
}) {
  const dragging = useContext(ItemContext)?.dragging ?? false
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={false}
      animate={dragging && !reduceMotion ? LIFT : REST}
      transition={LIFT_SPRING}
    >
      {children}
    </motion.div>
  )
}

type Point = { x: number; y: number }

// How a SortableGroup hears about its items' drags.
interface DragEvents {
  start: (id: string) => void
  drag: (id: string, point: Point) => void
  end: (id: string, point: Point) => void
}

const DragEventsContext = createContext<DragEvents | null>(null)

// framer-motion gives page coordinates; hit tests need viewport ones.
const viewportPoint = (info: PanInfo) => ({
  x: info.point.x - window.scrollX,
  y: info.point.y - window.scrollY
})

interface SortableListProps {
  ids: string[]
  // Called once on drop, with the item's old and new index.
  onMove: (from: number, to: number) => void
  children: (id: string, index: number) => ReactNode
  as?: 'div' | 'ol' | 'ul'
  className?: string
  itemClassName?: string
  disabled?: boolean
}

// A vertical list the user reorders by dragging an item's SortableHandle.
// Pointer events drive it, so it works with a mouse, a pen or a finger.
// While dragging, only the local order changes; onMove runs on drop.
export function SortableList({
  ids,
  onMove,
  children,
  as = 'div',
  className,
  itemClassName,
  disabled = false
}: SortableListProps) {
  const [order, setOrder] = useState<string[] | null>(null)
  // An item added or removed mid-drag makes the local order stale.
  const values =
    order &&
    order.length === ids.length &&
    order.every((id) => ids.includes(id))
      ? order
      : ids

  function drop(id: string) {
    const from = ids.indexOf(id)
    const to = values.indexOf(id)
    setOrder(null)
    if (from !== -1 && from !== to) onMove(from, to)
  }

  return (
    <Reorder.Group
      as={as}
      axis="y"
      values={values}
      onReorder={setOrder}
      className={className}
    >
      {values.map((id) => (
        <SortableItem
          key={id}
          id={id}
          as={as === 'div' ? 'div' : 'li'}
          className={itemClassName}
          disabled={disabled}
          onDrop={() => drop(id)}
        >
          {children(id, ids.indexOf(id))}
        </SortableItem>
      ))}
    </Reorder.Group>
  )
}

interface SortableGroupProps {
  ids: string[]
  // Called on every step of a drag, so the caller's own order stays live.
  onMove: (from: number, to: number) => void
  // The pointer position while an item is dragged.
  onDragAt?: (id: string, point: Point) => void
  // Called on release. Return true when something outside the list took the
  // item: it then goes back to where the drag started.
  onDropAt?: (id: string, point: Point) => boolean
  children: ReactNode
}

// A sortable area for callers that render their own SortableItems, in ids
// order, between other content. Unlike SortableList, it moves the caller's
// items on each step of the drag, not once on drop.
export function SortableGroup({
  ids,
  onMove,
  onDragAt,
  onDropAt,
  children
}: SortableGroupProps) {
  const drag = useRef<{ id: string; start: number } | null>(null)

  return (
    <Reorder.Group
      as="div"
      axis="y"
      values={ids}
      onReorder={(next) => {
        const id = drag.current?.id
        const from = id ? ids.indexOf(id) : -1
        const to = id ? next.indexOf(id) : -1
        if (from !== -1 && to !== -1 && from !== to) onMove(from, to)
      }}
    >
      <DragEventsContext.Provider
        value={{
          start: (id) => {
            drag.current = { id, start: ids.indexOf(id) }
          },
          drag: (id, point) => onDragAt?.(id, point),
          end: (id, point) => {
            const start = drag.current?.start ?? -1
            drag.current = null
            const now = ids.indexOf(id)
            if (onDropAt?.(id, point) && start !== -1 && now !== start)
              onMove(now, start)
          }
        }}
      >
        {children}
      </DragEventsContext.Provider>
    </Reorder.Group>
  )
}

// One draggable entry. Use it inside SortableList or SortableGroup, and put
// a SortableHandle inside it. With plain, it adds no lift effect: put a
// SortableLift around the part of the content that should lift.
export function SortableItem({
  id,
  as = 'div',
  className,
  disabled = false,
  plain = false,
  onDrop,
  children
}: {
  id: string
  as?: 'div' | 'li'
  className?: string
  disabled?: boolean
  plain?: boolean
  onDrop?: () => void
  children: ReactNode
}) {
  const events = useContext(DragEventsContext)
  const controls = useDragControls()
  const reduceMotion = useReducedMotion()
  const [dragging, setDragging] = useState(false)

  return (
    <Reorder.Item
      as={as}
      value={id}
      dragListener={false}
      dragControls={controls}
      layout="position"
      data-dragging={dragging || undefined}
      className={cn('relative', className)}
      initial={false}
      animate={plain ? undefined : dragging && !reduceMotion ? LIFT : REST}
      transition={{
        layout: reduceMotion ? { duration: 0 } : SLIDE,
        default: LIFT_SPRING
      }}
      dragTransition={{ bounceStiffness: 650, bounceDamping: 30 }}
      onDragStart={() => {
        setDragging(true)
        navigator.vibrate?.(8)
        events?.start(id)
      }}
      onDrag={(_, info) => events?.drag(id, viewportPoint(info))}
      onDragEnd={(_, info) => {
        setDragging(false)
        events?.end(id, viewportPoint(info))
        onDrop?.()
      }}
    >
      <ItemContext.Provider value={{ controls, dragging, disabled }}>
        {children}
      </ItemContext.Provider>
    </Reorder.Item>
  )
}

// The grip that starts a drag. touch-action: none keeps a finger on it from
// scrolling the page instead. Keyboard users move items with the list's own
// move buttons, so Tab skips the grip.
export function SortableHandle({
  label = 'Drag to reorder',
  className
}: {
  label?: string
  className?: string
}) {
  const item = useContext(ItemContext)
  if (!item) return null
  const { controls, dragging, disabled } = item

  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      disabled={disabled}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        if (disabled || event.button !== 0) return
        event.preventDefault()
        controls.start(event)
      }}
      className={cn(
        'flex shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-app-button text-slate-500 transition hover:bg-app-control hover:text-white active:cursor-grabbing disabled:pointer-events-none disabled:opacity-30',
        dragging && 'cursor-grabbing bg-white/15 text-white',
        className
      )}
    >
      <GripVertical className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}
