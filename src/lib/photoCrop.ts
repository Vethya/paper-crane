import type { PixelCrop } from 'react-image-crop'

// Large enough for the biggest circle at print quality, and well under
// MAX_PHOTO_BYTES once compressed.
const SIZE = 600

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
