'use client'

import { Toaster as Sonner, toast } from 'sonner'

export { toast }

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      // Radix modals set pointer-events: none on <body>; keep toasts clickable.
      style={{ pointerEvents: 'auto' }}
      toastOptions={{
        classNames: {
          toast:
            'border border-app-border bg-app-surface text-slate-100 shadow-xl',
          description: 'text-slate-400',
          // Sonner's own focus ring is black, which the dark toast hides.
          actionButton:
            'rounded-app-button bg-white text-app-background hover:bg-app-primaryHover focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-[#fff]',
          cancelButton:
            'rounded-app-button border border-app-controlBorder bg-app-control text-white'
        }
      }}
    />
  )
}
