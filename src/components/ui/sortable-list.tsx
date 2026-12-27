'use client'

import {
  createContext,
  useContext,
  useRef,
  useState,
  type MouseEvent,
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
import { ArrowDownIcon, ArrowUpIcon, GripIcon } from '@/components/ui/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const SMOOTH = { duration: 0.28, ease: [0.32, 0.72, 0, 1] } as const
const LIFT = { boxShadow: '0 18px 40px -12px rgb(0 0 0 / 0.5)' }
const REST = { boxShadow: '0 0 0 0 rgb(0 0 0 / 0)' }

// How far the pointer moves before a press becomes a drag, so that a slightly
// shaky click still counts as a click.
const DRAG_START = { distanceThreshold: 8 }

// Set after the first move. From then on the drag hint stays away.
const DRAGGED_KEY = 'has-dragged'

function stopHint() {
  try {
    localStorage.setItem(DRAGGED_KEY, '1')
  } catch {
    // Without storage the hint keeps showing.
  }
}

interface SortableItemContext {
  controls: DragControls
  dragging: boolean
  disabled: boolean
  // Moves the item by one place. Missing at that end of the list.
  moveUp?: () => void
  moveDown?: () => void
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

  return (
    <motion.div
      className={className}
      initial={false}
      animate={dragging ? LIFT : REST}
      transition={SMOOTH}
    >
      {children}
    </motion.div>
  )
}

// On a Mac, Ctrl and a click open the context menu.
const isMainPress = (event: PointerEvent) =>
  event.button === 0 && !event.ctrlKey

type Point = { x: number; y: number }

// How a SortableGroup hears about its items' drags.
interface DragEvents {
  start: (id: string) => void
  drag: (id: string, point: Point) => void
  end: (id: string, point: Point) => void
}

const ListContext = createContext<{
  ids: string[]
  onMove: (from: number, to: number) => void
  events?: DragEvents
} | null>(null)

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
  // Drag from any point of an item, for items without a SortableHandle.
  dragAnywhere?: boolean
  // Only the SortableLift inside an item lifts, not the whole item.
  plain?: boolean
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
  disabled = false,
  dragAnywhere = false,
  plain = false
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
      <ListContext.Provider value={{ ids, onMove }}>
        {values.map((id) => (
          <SortableItem
            key={id}
            id={id}
            as={as === 'div' ? 'div' : 'li'}
            className={itemClassName}
            disabled={disabled}
            dragAnywhere={dragAnywhere}
            plain={plain}
            onDrop={() => drop(id)}
          >
            {children(id, ids.indexOf(id))}
          </SortableItem>
        ))}
      </ListContext.Provider>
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
      <ListContext.Provider
        value={{
          ids,
          onMove,
          events: {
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
          }
        }}
      >
        {children}
      </ListContext.Provider>
    </Reorder.Group>
  )
}

// One draggable entry, with a SortableHandle inside it. With plain, only the
// SortableLift inside it lifts.
export function SortableItem({
  id,
  as = 'div',
  className,
  disabled = false,
  plain = false,
  dragAnywhere = false,
  onDrop,
  children
}: {
  id: string
  as?: 'div' | 'li'
  className?: string
  disabled?: boolean
  plain?: boolean
  dragAnywhere?: boolean
  onDrop?: () => void
  children: ReactNode
}) {
  const { ids = [], onMove, events } = useContext(ListContext) ?? {}
  const index = ids.indexOf(id)
  const moveTo = (to: number) => () => {
    stopHint()
    onMove?.(index, to)
  }
  const dragged = useRef(false)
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
      animate={plain ? undefined : dragging ? LIFT : REST}
      transition={{
        layout: reduceMotion ? { duration: 0 } : SMOOTH,
        default: SMOOTH
      }}
      dragTransition={{ bounceStiffness: 650, bounceDamping: 51 }}
      onPointerDown={(event: PointerEvent) => {
        dragged.current = false
        // A finger or a pen scrolls the list instead.
        if (!dragAnywhere || disabled || event.pointerType !== 'mouse') return
        if (isMainPress(event)) controls.start(event, DRAG_START)
      }}
      onClickCapture={(event: MouseEvent) => {
        // Letting go after a drag also fires a click.
        if (event.detail && dragged.current) event.stopPropagation()
      }}
      onDragStart={() => {
        setDragging(true)
        navigator.vibrate?.(8)
        events?.start(id)
      }}
      onDrag={(_, info) => {
        // A sideways slip moves nothing, so its click still counts.
        if (!dragged.current && Math.abs(info.offset.y) >= 8) {
          dragged.current = true
          stopHint()
        }
        events?.drag(id, viewportPoint(info))
      }}
      onDragEnd={(_, info) => {
        setDragging(false)
        events?.end(id, viewportPoint(info))
        onDrop?.()
      }}
    >
      <ItemContext.Provider
        value={{
          controls,
          dragging,
          disabled,
          moveUp: index > 0 ? moveTo(index - 1) : undefined,
          moveDown: index < ids.length - 1 ? moveTo(index + 1) : undefined
        }}
      >
        {children}
      </ItemContext.Provider>
    </Reorder.Item>
  )
}

// Says that its child can be dragged, until the user has dragged something.
export function DragHint({
  side,
  children
}: {
  side?: 'top' | 'right'
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)

  function change(next: boolean) {
    let known = false
    try {
      known = !!localStorage.getItem(DRAGGED_KEY)
    } catch {
      // Show the hint.
    }
    setOpen(next && !known)
  }

  return (
    <Tooltip open={open} onOpenChange={change} delayDuration={450}>
      {/* Only for a mouse. Focus would show it to people who cannot drag. */}
      <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>Drag to rearrange</TooltipContent>
    </Tooltip>
  )
}

// The grip that starts a drag. For people who cannot drag, a click opens a menu
// that moves the item, and so do the arrow keys. touch-action: none keeps a
// finger on it from scrolling the page instead.
export function SortableHandle({
  label = 'Drag to reorder',
  className
}: {
  label?: string
  className?: string
}) {
  const item = useContext(ItemContext)
  const [menuOpen, setMenuOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  if (!item) return null
  const { controls, dragging, disabled, moveUp, moveDown } = item

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DragHint>
        <DropdownMenuTrigger asChild>
          <button
            ref={button}
            type="button"
            aria-label={label}
            disabled={disabled}
            onPointerDown={(event) => {
              if (!isMainPress(event)) return
              // Also keeps the menu from opening before the click.
              event.preventDefault()
              controls.start(event, DRAG_START)
            }}
            onClick={() => setMenuOpen(true)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
              event.preventDefault()
              const move = event.key === 'ArrowUp' ? moveUp : moveDown
              move?.()
              // Moving the item in the page takes the focus away.
              requestAnimationFrame(() => button.current?.focus())
            }}
            className={cn(
              'flex h-10 w-[30px] shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-app-small text-slate-400 transition-colors hover:bg-app-control hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:pointer-events-none disabled:opacity-30 data-[state=open]:text-white sm:h-[30px] sm:w-[22px]',
              dragging && 'cursor-grabbing text-white',
              className
            )}
          >
            <GripIcon size={17} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
      </DragHint>
      <DropdownMenuContent align="start">
        <DropdownMenuItem disabled={!moveUp} onClick={moveUp}>
          <ArrowUpIcon />
          Move up
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!moveDown} onClick={moveDown}>
          <ArrowDownIcon />
          Move down
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
