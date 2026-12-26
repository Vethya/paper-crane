'use client'

import { useRef, type ComponentProps, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { LoadingLabel } from '@/components/ui/loading-label'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  confirmLabel: string
  onConfirm: () => void
  busy?: boolean // Keeps the dialog open while the action runs.
  onCloseAutoFocus?: ComponentProps<typeof DialogContent>['onCloseAutoFocus']
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  busy = false,
  onCloseAutoFocus
}: ConfirmDialogProps) {
  const opener = useRef<HTMLElement | null>(null)

  // There is no trigger element for Radix to return to, so remember what had
  // focus. A menu item is gone by then, so use the button that opened its menu.
  function rememberOpener() {
    const focused = document.activeElement as HTMLElement | null
    const menu = focused?.closest('[role="menu"]')
    opener.current = menu
      ? document.getElementById(menu.getAttribute('aria-labelledby') ?? '')
      : focused
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={rememberOpener}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (event.defaultPrevented || !opener.current?.isConnected) return
          event.preventDefault()
          opener.current.focus()
        }}
        className="max-w-xs"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={busy}
            aria-busy={busy}
            onClick={onConfirm}
          >
            <LoadingLabel loading={busy}>{confirmLabel}</LoadingLabel>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
