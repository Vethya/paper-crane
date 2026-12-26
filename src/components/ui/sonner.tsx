'use client'

import type { CSSProperties } from 'react'
import { usePathname } from 'next/navigation'
import { Toaster as Sonner, toast } from 'sonner'
import {
  CheckIcon,
  CloseIcon,
  InfoIcon,
  SpinnerIcon,
  WarningIcon
} from '@/components/ui/icons'

export { toast }

// Sonner reads its colors from these. Inverted, so a toast stands out from
// the page in both themes.
const style = {
  '--normal-bg': 'rgb(var(--app-foreground))',
  '--normal-text': 'rgb(var(--app-background))',
  '--normal-border': 'transparent',
  '--border-radius': '1.375rem',
  // Radix modals set pointer-events: none on <body>; keep toasts clickable.
  pointerEvents: 'auto'
} as CSSProperties

export function Toaster() {
  // Above the Resume Agent button, which sits at the bottom of the generator.
  const bottom = usePathname()?.startsWith('/generator') ? 76 : 26
  return (
    <Sonner
      position="bottom-center"
      offset={{ bottom }}
      mobileOffset={{ bottom }}
      style={style}
      icons={{
        success: <CheckIcon size={17} />,
        error: <WarningIcon size={17} />,
        info: <InfoIcon size={17} />,
        warning: <WarningIcon size={17} />,
        loading: <SpinnerIcon size={17} className="animate-spin" />,
        close: <CloseIcon size={12} />
      }}
      toastOptions={{
        classNames: {
          toast:
            '!inset-x-0 !mx-auto !w-fit !gap-2 !px-4 !py-[11px] !text-sm max-[600px]:!right-8 max-[600px]:!max-w-[calc(100%-2rem)]',
          title: '!font-semibold',
          description: '!text-inherit opacity-75',
          actionButton:
            '!h-[1.8125rem] !rounded-full !bg-app-background !px-3 !text-white focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-app-background',
          cancelButton: '!h-[1.8125rem] !rounded-full !bg-transparent !px-3'
        }
      }}
    />
  )
}
