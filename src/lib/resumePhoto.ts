import type { PixelCrop } from 'react-image-crop'
import { ApiError } from './queries'

// Large enough for the biggest circle at print quality, and well under
// MAX_PHOTO_BYTES once compressed.
const SIZE = 600

export const resumePhotoUrl = (id: string, photoId?: string | null) =>
  photoId ? `/api/resumes/${id}/photo?v=${photoId}` : null

/** Decodes an image file, or rejects when the browser cannot read it. */
export async function readImage(file: File): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    return image
  } catch (error) {
    URL.revokeObjectURL(image.src)
    throw error
  }
}

/** Redraws the chosen square as a new JPEG, which leaves its metadata behind. */
export function cropToJpeg(
  image: HTMLImageElement,
  { x, y, width, height }: PixelCrop
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d')!
  // JPEG has no transparency, so clear pixels would turn black.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, SIZE, SIZE)
  context.drawImage(image, x, y, width, height, 0, 0, SIZE, SIZE)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Empty canvas'))),
      'image/jpeg',
      0.85
    )
  )
}

/** Uploads the photo, or removes it when null. Returns the new photo ID. */
export async function saveResumePhoto(id: string, photo: Blob | null) {
  const response = await fetch(`/api/resumes/${id}/photo`, {
    method: photo ? 'PUT' : 'DELETE',
    body: photo,
    // The dialogs stay locked while saving, so a stalled request must end.
    signal: AbortSignal.timeout(30_000)
  })
  if (!response.ok) throw new ApiError(response.status)
  if (!photo) return null
  return ((await response.json()) as { photoId: string }).photoId
}

export async function photoAsBase64(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new ApiError(response.status)
  const bytes = new Uint8Array(await response.arrayBuffer())
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}
