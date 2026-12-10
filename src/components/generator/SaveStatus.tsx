'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { Check, LoaderCircle } from 'lucide-react'
import type { SaveState } from '@/atoms/saveState'

const fade = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.8 },
  transition: { duration: 0.2, ease: 'easeOut' }
} as const

// The autosaver turns 'saved' back into 'idle' after a short delay, which
// fades the check mark out.
export function SaveStatus({
  state,
  reviewing
}: {
  state: SaveState
  reviewing: boolean
}) {
  if (reviewing)
    return (
      <span className="review-accent-text text-xs">
        Saving paused while you review
      </span>
    )
  if (state === 'error')
    return <span className="text-xs text-red-400">Couldn’t save</span>

  return (
    <span
      role="status"
      className="relative flex h-4 w-4 items-center justify-center text-slate-400"
    >
      <AnimatePresence initial={false}>
        {state === 'saving' && (
          <motion.span key="saving" className="absolute" {...fade}>
            <LoaderCircle
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin"
            />
            <span className="sr-only">Saving</span>
          </motion.span>
        )}
        {state === 'saved' && (
          <motion.span key="saved" className="absolute" {...fade}>
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="sr-only">Saved</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
