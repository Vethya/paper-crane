import { ButtonHTMLAttributes, ReactNode } from 'react'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

// Base button styles using Tailwind classes
interface BaseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  className?: string
}

export function AddButton({ children, className, ...props }: BaseButtonProps) {
  return (
    <button
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 rounded-app-button px-2.5 py-1.5 text-sm font-medium text-slate-400 transition-colors hover:bg-app-control hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          className
        )
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function IconButton({ children, className, ...props }: BaseButtonProps) {
  return (
    <button
      className={twMerge(
        clsx(
          'flex items-center outline-none border-none bg-transparent text-white rounded-app-small hover:bg-app-controlHover focus:bg-app-controlHover focus:outline-none',
          className
        )
      )}
      {...props}
    >
      {children}
    </button>
  )
}
