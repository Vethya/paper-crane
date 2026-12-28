import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { LoadingLabel } from '@/components/ui/loading-label'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-[7px] whitespace-nowrap rounded-full font-semibold transition-[color,background-color,opacity,transform] duration-200 ease-smooth focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 motion-safe:active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-white text-app-background hover:bg-app-primaryHover',
        secondary: 'bg-app-control text-white hover:bg-app-controlHover',
        ghost: 'text-slate-400 hover:bg-app-control hover:text-white',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-[hsl(358_62%_44%)]',
        'ghost-destructive': 'text-red-400 hover:bg-red-500/10'
      },
      // Larger on phones, where a finger needs a bigger target.
      size: {
        default:
          'h-[2.625rem] px-4 text-[0.9375rem] sm:h-[2.1875rem] sm:text-sm',
        sm: 'h-[2.375rem] px-3.5 text-[0.8125rem] sm:h-[1.8125rem] sm:px-3',
        icon: 'size-10 sm:size-[1.875rem]'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  // Shows a spinner in place of the label and blocks clicks. Pass true or false
  // on a button that can load, so its label can fade. No effect with asChild.
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading}
        {...props}
      >
        {asChild || loading === undefined ? (
          children
        ) : (
          <LoadingLabel loading={loading}>{children}</LoadingLabel>
        )}
      </Comp>
    )
  }
)
Button.displayName = 'Button'

export { Button, buttonVariants }
