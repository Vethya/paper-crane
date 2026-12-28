'use client'

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react'
import { motion, useDragControls, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

// How long a finger holds a chip before a drag starts.
const HOLD_MS = 300

// How far past the list's edge the pointer can slip before the drag stops
// counting. Then the chips go back to where they were.
const SLIP = 16

interface SortableChipsProps {
  ids: string[]
  onMove: (from: number, to: number) => void
  disabled?: boolean
  children: (id: string, index: number) => ReactNode
}

// Chips that wrap over several rows, for a positioned flex container. The user
// drags them within it, or moves them with the arrow keys. SortableList cannot
// do this: framer-motion's Reorder sorts along one axis only.
// While dragging, only the local order changes; onMove runs on drop.
export function SortableChips({
  ids,
  onMove,
  disabled = false,
  children
}: SortableChipsProps) {
  const [order, setOrder] = useState<string[] | null>(null)
  const nodes = useRef(new Map<string, HTMLElement>())
  const values =
    order?.length === ids.length && order.every((id) => ids.includes(id))
      ? order
      : ids

  // offsetLeft and offsetTop ignore the transforms of running animations.
  function dragTo(id: string, clientX: number, clientY: number) {
    const parent = nodes.current.get(id)?.offsetParent
    if (!parent) return
    const box = parent.getBoundingClientRect()
    const x = clientX - box.left - parent.clientLeft
    const y = clientY - box.top - parent.clientTop
    if (
      x < -SLIP ||
      y < -SLIP ||
      x > parent.clientWidth + SLIP ||
      y > parent.clientHeight + SLIP
    )
      return setOrder(null)

    const others = values.filter((value) => value !== id)
    const boxes = others.map((value) => {
      const node = nodes.current.get(value)!
      const left = node.offsetLeft
      const top = node.offsetTop
      return {
        left,
        top,
        right: left + node.offsetWidth,
        bottom: top + node.offsetHeight
      }
    })
    const over = boxes.findIndex(
      (chip) =>
        x >= chip.left && x <= chip.right && y >= chip.top && y <= chip.bottom
    )
    const last = boxes.at(-1)
    let to: number
    if (over !== -1) {
      const middle = (boxes[over].left + boxes[over].right) / 2
      to = x > middle ? over + 1 : over
    } else if (last && (y > last.bottom || (y >= last.top && x > last.right)))
      to = others.length
    else return
    const next = [...others.slice(0, to), id, ...others.slice(to)]
    if (next.some((value, i) => value !== values[i])) setOrder(next)
  }

  function move(from: number, to: number) {
    if (disabled || to < 0 || to >= ids.length || from === to) return
    onMove(from, to)
  }

  return values.map((id) => (
    <SortableChip
      key={id}
      disabled={disabled}
      nodeRef={(node) => {
        if (node) nodes.current.set(id, node)
        else nodes.current.delete(id)
      }}
      onDrag={(x, y) => dragTo(id, x, y)}
      onDrop={() => {
        setOrder(null)
        move(ids.indexOf(id), values.indexOf(id))
      }}
      onStep={(step) => move(ids.indexOf(id), ids.indexOf(id) + step)}
    >
      {children(id, ids.indexOf(id))}
    </SortableChip>
  ))
}

function SortableChip({
  disabled,
  nodeRef,
  onDrag,
  onDrop,
  onStep,
  children
}: {
  disabled: boolean
  nodeRef: (node: HTMLElement | null) => void
  onDrag: (x: number, y: number) => void
  onDrop: () => void
  onStep: (step: 1 | -1) => void
  children: ReactNode
}) {
  const controls = useDragControls()
  const reduceMotion = useReducedMotion()
  const [dragging, setDragging] = useState(false)
  const dragged = useRef(false)
  const held = useRef(false)
  const cancelHold = useRef<() => void>(undefined)
  const element = useRef<HTMLElement | null>(null)

  // A finger scrolls the page until it has held the chip.
  useEffect(() => {
    const node = element.current
    const keepPage = (event: TouchEvent) => {
      if (held.current) event.preventDefault()
    }
    node?.addEventListener('touchmove', keepPage, { passive: false })
    return () => {
      node?.removeEventListener('touchmove', keepPage)
      cancelHold.current?.()
    }
  }, [])

  function press(event: ReactPointerEvent) {
    dragged.current = false
    if (disabled || event.button !== 0 || event.ctrlKey) return
    if ((event.target as Element).closest('input')) return
    if (event.pointerType === 'mouse') {
      controls.start(event, { distanceThreshold: 8 })
      return
    }
    const { clientX, clientY } = event
    const stop = new AbortController()
    const timer = setTimeout(() => {
      stop.abort()
      held.current = true
      navigator.vibrate?.(8)
      controls.start(event, { distanceThreshold: 1 })
      const release = () => (held.current = false)
      window.addEventListener('pointerup', release, { once: true })
      window.addEventListener('pointercancel', release, { once: true })
    }, HOLD_MS)
    cancelHold.current = () => {
      clearTimeout(timer)
      stop.abort()
    }
    const cancel = cancelHold.current
    const options = { signal: stop.signal }
    window.addEventListener('pointerup', cancel, options)
    window.addEventListener('pointercancel', cancel, options)
    window.addEventListener(
      'pointermove',
      (move) => {
        if (Math.hypot(move.clientX - clientX, move.clientY - clientY) > 8)
          cancel()
      },
      options
    )
  }

  function key(event: KeyboardEvent) {
    const target = event.target as HTMLElement
    if (target.tagName !== 'BUTTON' || disabled) return
    const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!back && event.key !== 'ArrowRight' && event.key !== 'ArrowDown') return
    event.preventDefault()
    onStep(back ? -1 : 1)
    // Moving the chip in the page takes the focus away.
    requestAnimationFrame(() => target.focus())
  }

  return (
    <motion.div
      ref={(node) => {
        element.current = node
        nodeRef(node)
      }}
      drag
      dragListener={false}
      dragControls={controls}
      dragSnapToOrigin
      dragMomentum={false}
      dragTransition={{ bounceStiffness: 650, bounceDamping: 51 }}
      layout="position"
      transition={{ layout: { duration: reduceMotion ? 0 : 0.2 } }}
      className={cn(
        'min-w-0 max-w-full select-none rounded-full [-webkit-touch-callout:none]',
        !disabled && 'cursor-grab',
        dragging && 'z-10 cursor-grabbing shadow-lg'
      )}
      onPointerDown={press}
      onContextMenu={(event) => held.current && event.preventDefault()}
      onKeyDown={key}
      onClickCapture={(event) => {
        // Letting go after a drag also fires a click.
        if (event.detail && dragged.current) event.stopPropagation()
      }}
      onDragStart={() => {
        dragged.current = true
        setDragging(true)
      }}
      onDrag={(_, info) =>
        onDrag(info.point.x - window.scrollX, info.point.y - window.scrollY)
      }
      onDragEnd={() => {
        setDragging(false)
        onDrop()
      }}
    >
      {children}
    </motion.div>
  )
}
