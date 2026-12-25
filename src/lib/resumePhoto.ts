export const resumePhotoUrl = (id: string, photoId?: string | null) =>
  photoId ? `/api/resumes/${id}/photo?v=${photoId}` : null

// Only the open resume's photo, so each build does not download it again.
let current: { url: string; photo: Promise<string> } | null = null

/** Loads the photo as base64. */
export function loadPhoto(url: string): Promise<string> {
  if (current?.url === url) return current.photo
  const entry = { url, photo: download(url) }
  current = entry
  // A failure is not kept, so the next call tries again.
  entry.photo.catch(() => {
    if (current === entry) current = null
  })
  return entry.photo
}

async function download(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`Photo request failed: ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}

/** Clears the photo from memory, for another resume or a sign-out. */
export function forgetPhoto() {
  current = null
}
