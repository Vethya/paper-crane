'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { toast } from '@/components/ui/sonner'
import { deleteDraft, hasDraft, importDraft, useHasDraft } from './resumeDraft'

const large = 'h-12 px-[1.375rem] text-[0.9375rem] sm:h-12 sm:text-[0.9375rem]'

// The buttons that open the resume builder. Compact shows only the main one,
// for the header.
export function StartActions({ compact = false }: { compact?: boolean }) {
  const router = useRouter()
  const returning = useHasDraft()
  const fileInput = useRef<HTMLInputElement>(null)
  // What to do once the user agrees to lose the draft.
  const [asking, setAsking] = useState<(() => void) | null>(null)

  // Checks again on click: another tab may have saved a draft just now.
  function askFirst(action: () => void) {
    if (hasDraft()) setAsking(() => action)
    else action()
  }

  function startNew() {
    deleteDraft()
    router.push('/generator')
  }

  // The draft stays until a valid file replaces it, so closing the file picker
  // loses nothing.
  function chooseFile() {
    fileInput.current?.click()
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return

    try {
      await importDraft(await file.text())
      router.push('/generator')
    } catch {
      toast.error(
        'We couldn’t read a resume from that file. Choose a JSON file exported from Paper Crane or in the JSON Resume format.'
      )
    } finally {
      // Lets the user pick the same file again.
      input.value = ''
    }
  }

  const size = compact ? undefined : large

  return (
    <>
      {returning ? (
        <Button asChild className={size}>
          <Link href="/generator">
            {compact ? 'Continue' : 'Continue your resume'}
          </Link>
        </Button>
      ) : (
        <Button className={size} onClick={() => askFirst(startNew)}>
          Make my resume
        </Button>
      )}

      {!compact && (
        <>
          {returning && (
            <Button
              variant="secondary"
              className={size}
              onClick={() => askFirst(startNew)}
            >
              Start a new one
            </Button>
          )}
          <Button
            variant="secondary"
            className={size}
            onClick={() => askFirst(chooseFile)}
          >
            Import JSON
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            aria-label="Resume JSON file"
            onChange={(event) => void importFile(event)}
            className="hidden"
          />
        </>
      )}

      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => !open && setAsking(null)}
        title="Start over?"
        description="This deletes the resume saved in this browser."
        confirmLabel="Start over"
        onConfirm={() => {
          setAsking(null)
          asking?.()
        }}
      />
    </>
  )
}
