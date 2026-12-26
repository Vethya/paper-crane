'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CheckIcon, SpinnerIcon } from '@/components/ui/icons'
import type { SaveState } from '@/atoms/saveState'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'

// Fades the icons in and out. Reduced motion keeps the fade but drops the scale.
function fade(reduceMotion: boolean | null) {
  const scale = reduceMotion ? 1 : 0.8
  return {
    initial: { opacity: 0, scale },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale },
    transition: { duration: 0.2, ease: 'easeOut' }
  } as const
}

// Always shows an icon: a spinner while a change waits to save or is saving,
// otherwise a check mark. Hovering or focusing it explains the icon.
export function SaveStatus({
  state,
  reviewing
}: {
  state: SaveState
  reviewing: boolean
}) {
  const reduceMotion = useReducedMotion()

  if (reviewing)
    return (
      <span className="review-accent-text text-xs">
        <span className="max-sm:sr-only">Saving paused while you review</span>
        <span aria-hidden="true" className="sm:hidden">
          Paused
        </span>
      </span>
    )
  if (state === 'error')
    return <span className="text-xs text-red-400">Couldn’t save</span>

  // 'pending' means a change is not saved yet, so it shows the spinner too.
  const saving = state === 'pending' || state === 'saving'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="status"
          tabIndex={0}
          className="relative flex h-4 w-4 items-center justify-center rounded-full text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AnimatePresence initial={false}>
            {saving ? (
              <motion.span
                key="saving"
                className="absolute"
                {...fade(reduceMotion)}
              >
                <SpinnerIcon
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin"
                />
                <span className="sr-only">Saving</span>
              </motion.span>
            ) : (
              <motion.span
                key="saved"
                className="absolute"
                {...fade(reduceMotion)}
              >
                <CheckIcon aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="sr-only">Saved</span>
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {saving ? 'Saving…' : 'All changes saved'}
      </TooltipContent>
    </Tooltip>
  )
}
