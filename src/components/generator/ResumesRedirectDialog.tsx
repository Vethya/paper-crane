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
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Select a resume first</DialogTitle>
          <DialogDescription>
            To edit a saved resume, open it from the Resumes page rather than
            navigating here directly.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button onClick={() => router.push('/resumes')}>Go to Resumes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
