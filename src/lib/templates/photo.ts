// Templates with a place for a photo. The others leave it out of the PDF.
export const PHOTO_TEMPLATES = [7, 10, 11, 12, 13, 14]

// The photo's name next to resume.tex
export const PHOTO_FILE = 'photo.jpg'

export function supportsPhoto(template?: number): boolean {
  return PHOTO_TEMPLATES.includes(template ?? 0)
}

export const MAX_PHOTO_BYTES = 300_000

export function isJpeg(bytes: Uint8Array): boolean {
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
}
