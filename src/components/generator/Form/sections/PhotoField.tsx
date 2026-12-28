import { useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAtom, useAtomValue, useStore } from 'jotai'
import { useQueryClient } from '@tanstack/react-query'
import { useWatch } from 'react-hook-form'
import type { PixelCrop } from 'react-image-crop'
import { CameraIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { loadedResumeIdAtom, resumePhotoAtom } from '@/atoms/resume'
import { ApiError, queryKeys, type SavedResume } from '@/lib/queries'
import { cn } from '@/lib/utils'
import { cropToJpeg, readImage } from '@/lib/photoCrop'
import { resumePhotoUrl } from '@/lib/resumePhoto'
import { saveResumePhoto } from '@/lib/saveResumePhoto'
import { PHOTO_TEMPLATES, supportsPhoto } from '@/lib/templates/photo'
import { useFileDrop } from '@/hooks/useFileDrop'
import type { FormValues } from '@/types'
import { PhotoCropDialog } from './PhotoCropDialog'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

const photoTemplates = new Intl.ListFormat('en', {
  type: 'disjunction'
}).format(PHOTO_TEMPLATES.map(String))

export function PhotoField() {
  const resumeId = useSearchParams().get('id')
  const template = useWatch<FormValues, 'selectedTemplate'>({
    name: 'selectedTemplate'
  })
  const store = useStore()
  const client = useQueryClient()
  const account = useQueryAccount()
  const loaded = useAtomValue(loadedResumeIdAtom) === resumeId
  const [photo, setPhoto] = useAtom(resumePhotoAtom)
  const inputRef = useRef<HTMLInputElement>(null)
  const pickRef = useRef<HTMLButtonElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const newestPick = useRef(0)
  const notShown = !!photo && !supportsPhoto(template)
  const { ref: dropRef, drag } = useFileDrop<HTMLDivElement>(
    dropFiles,
    !resumeId || !loaded || saving || !!image
  )

  // These dialogs have no trigger for Radix to return focus to.
  function returnFocus(event: Event) {
    event.preventDefault()
    pickRef.current?.focus()
  }

  function closeCrop() {
    if (image) URL.revokeObjectURL(image.src)
    setImage(null)
  }

  function dropFiles(files: File[]) {
    if (files.length === 1) return void pick(files[0])
    newestPick.current++
    setFileError('Drop one photo at a time.')
  }

  async function pick(file?: File) {
    if (!file) return
    const id = ++newestPick.current
    setFileError(null)
    const picked = await readImage(file).catch(() => null)
    // A newer file was chosen while this one was opening.
    if (id !== newestPick.current) {
      if (picked) URL.revokeObjectURL(picked.src)
    } else if (picked) setImage(picked)
    else setFileError('Unable to open that file. Try a JPG, PNG or WebP photo.')
  }

  async function save(id: string, area: PixelCrop | null) {
    setSaving(true)
    try {
      const jpeg = image && area ? await cropToJpeg(image, area) : null
      const photoId = await saveResumePhoto(id, jpeg)
      client.setQueryData<SavedResume>(
        queryKeys.resume(account, id),
        (current) => current && { ...current, photoId: photoId ?? undefined }
      )
      // Another resume may have opened while this one was saving.
      if (store.get(loadedResumeIdAtom) === id)
        setPhoto(resumePhotoUrl(id, photoId))
      closeCrop()
      setConfirmOpen(false)
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      const action = area ? 'save' : 'remove'
      toast.error(
        status === 401
          ? `Sign in again to ${action} the photo.`
          : // 503 means this server has no photo storage, or cannot reach it.
            area && status === 503
            ? 'Photo storage is not available on this server, so the photo was not saved.'
            : `Unable to ${action} the photo.`
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="col-span-2">
      <div
        ref={dropRef}
        data-testid="photo-drop"
        className="relative flex flex-wrap items-center gap-x-[13px] gap-y-2"
      >
        {photo && photo !== brokenPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- Private, so the image optimizer cannot fetch it.
          <img
            src={photo}
            alt="Your profile photo"
            onError={() => setBrokenPhoto(photo)}
            className="size-[4.1875rem] rounded-full object-cover"
          />
        ) : (
          <div className="flex size-[4.1875rem] shrink-0 items-center justify-center rounded-full bg-app-control text-slate-400">
            <CameraIcon className="h-5 w-5" aria-hidden />
          </div>
        )}
        {resumeId ? (
          <div className="flex gap-2">
            <Button
              ref={pickRef}
              type="button"
              variant="secondary"
              size="sm"
              disabled={!loaded || saving}
              aria-describedby={
                cn(fileError && 'photo-error', notShown && 'photo-notice') ||
                undefined
              }
              onClick={() => inputRef.current?.click()}
            >
              {photo ? 'Change photo' : 'Add photo'}
            </Button>
            {photo && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => setConfirmOpen(true)}
              >
                Remove
              </Button>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            <Link href="/login" className="text-slate-200 underline">
              Sign in
            </Link>{' '}
            to add a photo.
          </p>
        )}
        {drag && (
          // Part of the row, so a drop on its edge counts too.
          <div
            aria-hidden
            className={cn(
              'absolute -inset-2 z-10 flex items-center justify-center gap-2 rounded-app-card bg-app-control text-sm font-semibold text-white ring-2 ring-inset ring-ring transition-colors duration-200 animate-in fade-in-0 motion-reduce:animate-none',
              drag === 'target' && 'bg-app-controlHover'
            )}
          >
            <CameraIcon className="h-5 w-5" />
            Drop photo here
          </div>
        )}
      </div>
      {/* Stays mounted, so screen readers announce a notice added later. */}
      <div role="status">
        {fileError && (
          <p
            id="photo-error"
            className="mt-2 text-xs text-red-600 dark:text-red-400"
          >
            {fileError}
          </p>
        )}
        {notShown && (
          <p
            id="photo-notice"
            className="mt-2 text-xs text-red-600 dark:text-red-400"
          >
            This template doesn&apos;t show a photo. Yours is saved, and will
            appear if you switch to template {photoTemplates}.
          </p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        aria-label="Photo file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          void pick(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      {resumeId && image && (
        <PhotoCropDialog
          image={image}
          saving={saving}
          onCancel={closeCrop}
          onCloseAutoFocus={returnFocus}
          onSave={(area) => save(resumeId, area)}
        />
      )}
      {resumeId && (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          onCloseAutoFocus={returnFocus}
          title="Remove photo?"
          description="The photo will be deleted from this resume. This action cannot be undone."
          confirmLabel="Remove"
          onConfirm={() => save(resumeId, null)}
          busy={saving}
        />
      )}
    </div>
  )
}
