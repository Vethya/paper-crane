import * as React from 'react'

import { cn } from '@/lib/utils'

// A filled box with no border. Text is 16px on phones, or iOS zooms in on focus.
export const fieldClasses =
  'w-full rounded-app-button bg-app-control px-3.5 text-base text-white transition-[background-color,box-shadow] duration-200 placeholder:text-slate-400 hover:bg-app-controlHover focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 sm:text-sm'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(fieldClasses, 'h-11 sm:h-[2.375rem]', className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'

export { Input }
