import { useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAtom, useAtomValue, useStore } from 'jotai'
import { useQueryClient } from '@tanstack/react-query'
import { useWatch } from 'react-hook-form'
import type { PixelCrop } from 'react-image-crop'
import { CameraIcon } from '@/components/ui/icons'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { loadedResumeIdAtom, resumePhotoAtom } from '@/atoms/resume'
import { ApiError, queryKeys, type SavedResume } from '@/lib/queries'
import { cropToJpeg, readImage } from '@/lib/photoCrop'
import { resumePhotoUrl } from '@/lib/resumePhoto'
import { saveResumePhoto } from '@/lib/saveResumePhoto'
import { PHOTO_TEMPLATES, supportsPhoto } from '@/lib/templates/photo'
import type { FormValues } from '@/types'
import { PhotoCropDialog } from './PhotoCropDialog'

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
  const notShown = !!photo && !supportsPhoto(template)

  // These dialogs have no trigger for Radix to return focus to.
  function returnFocus(event: Event) {
    event.preventDefault()
    pickRef.current?.focus()
  }

  function closeCrop() {
    if (image) URL.revokeObjectURL(image.src)
    setImage(null)
  }

  async function pick(file?: File) {
    if (!file) return
    try {
      setImage(await readImage(file))
    } catch {
      toast.error('Unable to open that image. Try a JPG, PNG or WebP file.')
    }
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {photo && photo !== brokenPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- Private, so the image optimizer cannot fetch it.
          <img
            src={photo}
            alt="Your profile photo"
            onError={() => setBrokenPhoto(photo)}
            className="h-16 w-16 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-dashed border-app-controlBorder bg-app-control text-slate-400">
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
              aria-describedby={notShown ? 'photo-notice' : undefined}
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
      </div>
      {/* Stays mounted, so screen readers announce a notice added later. */}
      <div role="status">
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
        <Dialog
          open={confirmOpen}
          onOpenChange={(open) => !saving && setConfirmOpen(open)}
        >
          <DialogContent
            showCloseButton={false}
            onCloseAutoFocus={returnFocus}
            className="max-w-sm border border-app-border bg-app-surface text-slate-100"
          >
            <DialogHeader>
              <DialogTitle className="text-white">Remove photo?</DialogTitle>
              <DialogDescription className="text-slate-400">
                The photo will be deleted from this resume. This action cannot
                be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                // The theme's red is too light for white text in light mode.
                className="bg-red-600 text-[rgb(255_255_255)] hover:bg-red-700"
                disabled={saving}
                onClick={() => save(resumeId, null)}
              >
                {saving ? 'Removing…' : 'Remove'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
