import { motion, MotionConfig } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * The background of the selected tab. Render it only inside that tab: the next
 * pill with the same id slides over from the last one's place.
 */
export function SlidingPill({
  id,
  className
}: {
  id: string
  className?: string
}) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.36, ease: [0.32, 0.72, 0, 1] }}
    >
      <motion.span
        layoutId={id}
        className={cn(
          'absolute inset-0 rounded-full bg-app-control',
          className
        )}
      />
    </MotionConfig>
  )
}
