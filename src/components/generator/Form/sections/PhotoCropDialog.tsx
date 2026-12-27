import { useState } from 'react'
import {
  ReactCrop,
  centerCrop,
  convertToPixelCrop,
  makeAspectCrop,
  type PercentCrop,
  type PixelCrop
} from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface Props {
  image: HTMLImageElement
  saving: boolean
  onCancel: () => void
  onCloseAutoFocus?: (event: Event) => void
  onSave: (area: PixelCrop) => void
}

export function PhotoCropDialog({
  image,
  saving,
  onCancel,
  onCloseAutoFocus,
  onSave
}: Props) {
  const { naturalWidth, naturalHeight } = image
  // Percent, so the selection holds when the image is resized on screen.
  const [crop, setCrop] = useState<PercentCrop>(() =>
    centerCrop(
      makeAspectCrop({ unit: '%', width: 100 }, 1, naturalWidth, naturalHeight),
      naturalWidth,
      naturalHeight
    )
  )

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={onCloseAutoFocus}
        className="max-h-[calc(100svh-2rem)] max-w-md overflow-y-auto border border-app-border bg-app-surface text-slate-100"
      >
        <DialogHeader>
          <DialogTitle className="text-white">Crop photo</DialogTitle>
          <DialogDescription className="text-slate-400">
            Drag the square to move it, or a corner to resize it. You can also
            use Tab and the arrow keys. Most templates with a photo show only
            the circle.
          </DialogDescription>
        </DialogHeader>
        {/* A square of one size, so the dialog does not change with the photo. */}
        <div className="mx-auto flex aspect-square w-full max-w-[calc(50svh+2rem)] items-center justify-center rounded-app-small bg-[rgb(0_0_0/0.4)] p-4 [container-type:inline-size]">
          <ReactCrop
            crop={crop}
            onChange={(_, percent) => setCrop(percent)}
            aspect={1}
            minWidth={48}
            keepSelection
            ruleOfThirds
            disabled={saving}
            className="photo-crop max-h-[100cqw]"
            renderSelectionAddon={() => (
              <div className="photo-crop-circle pointer-events-none absolute inset-0 rounded-full" />
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- A local file, which the image optimizer cannot fetch. */}
            <img src={image.src} alt="Photo to crop" />
          </ReactCrop>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() =>
              onSave(convertToPixelCrop(crop, naturalWidth, naturalHeight))
            }
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save photo'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
