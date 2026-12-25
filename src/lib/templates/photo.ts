// Templates with a place for a photo. The others leave it out of the PDF.
const PHOTO_TEMPLATES = [7, 10, 11, 12, 13, 14]

// The photo's name next to resume.tex
export const PHOTO_FILE = 'photo.jpg'

export function supportsPhoto(template?: number): boolean {
  return PHOTO_TEMPLATES.includes(template ?? 0)
}
