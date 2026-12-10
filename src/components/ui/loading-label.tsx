import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LoadingLabelProps {
  loading: boolean
  children: ReactNode
  className?: string
}

// Swaps a button's label for a spinner without changing the button's size:
// the label stays in the layout (and the accessibility tree) at zero opacity
// while the spinner sits on top of it. Screen readers also hear "Loading".
export function LoadingLabel({
  loading,
  children,
  className
}: LoadingLabelProps) {
  return (
    <span
      className={cn('inline-grid place-items-center gap-[inherit]', className)}
    >
      <span
        className={cn(
          'col-start-1 row-start-1 inline-flex items-center gap-[inherit] transition-opacity duration-150',
          loading && 'opacity-0'
        )}
      >
        {children}
      </span>
      <Loader2
        aria-hidden="true"
        className={cn(
          'col-start-1 row-start-1 h-4 w-4 animate-spin transition-opacity duration-150',
          !loading && 'opacity-0'
        )}
      />
      {loading && <span className="sr-only">Loading</span>}
    </span>
  )
}
