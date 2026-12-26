'use client'

import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface ResumesRedirectDialogProps {
  open: boolean
}

export function ResumesRedirectDialog({ open }: ResumesRedirectDialogProps) {
  const router = useRouter()

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="border-app-border bg-app-surface text-slate-100 sm:max-w-md"
        showCloseButton={false}
      >
        <DialogHeader>
          <DialogTitle className="text-white">
            Select a resume first
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            To edit a saved resume, open it from the Resumes page rather than
            navigating here directly.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="bg-transparent border-t-0 pt-2">
          <Button onClick={() => router.push('/resumes')}>Go to Resumes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
