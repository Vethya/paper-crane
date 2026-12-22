import { ApiError } from './queries'

export const resumePhotoUrl = (id: string, photoId?: string | null) =>
  photoId ? `/api/resumes/${id}/photo?v=${photoId}` : null

/** The photo could not be loaded, so callers can go on without it. */
export class PhotoLoadError extends Error {}

// Only the open resume's photo, so each render does not download it again.
// Kept apart from the template files, because sign-out has to clear it.
let current: { url: string; bytes: Promise<Uint8Array> } | null = null
// The last address that failed. Until it is due again, renders go on without
// the photo at once instead of each waiting for the same failure.
let failed: { url: string; at: number } | null = null

const TIME_LIMIT = 10_000
const RETRY_AFTER = 30_000

export const photoFailed = (url: string) =>
  failed?.url === url && Date.now() - failed.at < RETRY_AFTER

/** Lets the next load try a failed photo again at once. */
export function retryPhoto() {
  failed = null
}

export function loadPhoto(url: string): Promise<Uint8Array> {
  if (current?.url === url) return current.bytes
  if (photoFailed(url))
    return Promise.reject(new PhotoLoadError('The photo failed just now'))
  const entry = { url, bytes: fetchPhoto(url) }
  current = entry
  entry.bytes.catch(() => {
    if (current !== entry) return
    current = null
    failed = { url, at: Date.now() }
  })
  return entry.bytes
}

async function fetchPhoto(url: string) {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIME_LIMIT)
    })
    if (!response.ok) throw new Error(`Status ${response.status}`)
    return new Uint8Array(await response.arrayBuffer())
  } catch (cause) {
    throw new PhotoLoadError('Unable to load the photo', { cause })
  }
}

export function forgetPhoto() {
  current = failed = null
}

export async function photoAsBase64(url: string): Promise<string> {
  retryPhoto()
  const bytes = await loadPhoto(url)
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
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
