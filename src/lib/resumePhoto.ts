export const resumePhotoUrl = (id: string, photoId?: string | null) =>
  photoId ? `/api/resumes/${id}/photo?v=${photoId}` : null

/** The photo could not be loaded, so callers can go on without it. */
export class PhotoLoadError extends Error {}

// Only the open resume's photo, so each render does not download it again.
// Kept apart from the template files, because sign-out has to clear it.
let current: { url: string; bytes: Promise<Uint8Array> } | null = null

export function loadPhoto(url: string): Promise<Uint8Array> {
  if (current?.url === url) return current.bytes
  const entry = { url, bytes: fetchPhoto(url) }
  current = entry
  entry.bytes.catch(() => {
    // Not cached, so the next render tries again.
    if (current === entry) current = null
  })
  return entry.bytes
}

async function fetchPhoto(url: string) {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Status ${response.status}`)
    return new Uint8Array(await response.arrayBuffer())
  } catch (cause) {
    throw new PhotoLoadError('Unable to load the photo', { cause })
  }
}

export function forgetPhoto() {
  current = null
}

export async function photoAsBase64(url: string): Promise<string> {
  const bytes = await loadPhoto(url)
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}
