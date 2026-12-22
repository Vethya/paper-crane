export const resumePhotoUrl = (id: string, photoId?: string | null) =>
  photoId ? `/api/resumes/${id}/photo?v=${photoId}` : null

/** The photo could not be loaded, so callers can go on without it. */
export class PhotoLoadError extends Error {}

/** The photo is no longer needed. Not a failure, so nobody is told. */
export class PhotoDroppedError extends Error {}

type Download = {
  url: string
  bytes: Promise<Uint8Array>
  loading: boolean
  request: AbortController
}

// Only the open resume's photo, so each render does not download it again.
// Kept apart from the template files, because sign-out has to clear it.
let current: Download | null = null
// The last address that failed. Until it is due again, renders go on without
// the photo at once instead of each waiting for the same failure.
let failed: { url: string; at: number } | null = null

const TIME_LIMIT = 20_000
const RETRY_AFTER = 30_000

export const photoFailed = (url: string) =>
  failed?.url === url && Date.now() - failed.at < RETRY_AFTER

/** Lets the next load try a failed photo again at once. */
export function retryPhoto() {
  failed = null
}

/** Loads the photo to show now, and drops any other that is still loading. */
export function loadPhoto(url: string): Promise<Uint8Array> {
  if (current?.url === url) return current.bytes
  dropPhoto()
  if (photoFailed(url))
    return Promise.reject(new PhotoLoadError('The photo failed just now'))
  const request = new AbortController()
  const entry = { url, bytes: fetchPhoto(url, request), loading: true, request }
  current = entry
  entry.bytes.then(
    () => {
      entry.loading = false
    },
    () => {
      if (current !== entry) return
      current = null
      failed = { url, at: Date.now() }
    }
  )
  return entry.bytes
}

/**
 * The photo that loadPhoto started. A build can get here long after it was
 * asked for, so it must not start a download that may no longer be needed.
 */
export function currentPhoto(url: string): Promise<Uint8Array> {
  if (current?.url === url) return current.bytes
  return Promise.reject(
    failed?.url === url
      ? new PhotoLoadError('The photo failed just now')
      : new PhotoDroppedError()
  )
}

async function fetchPhoto(url: string, request: AbortController) {
  const timer = setTimeout(() => request.abort(), TIME_LIMIT)
  try {
    const response = await fetch(url, { signal: request.signal })
    if (!response.ok) throw new Error(`Status ${response.status}`)
    return new Uint8Array(await response.arrayBuffer())
  } catch (cause) {
    if (request.signal.reason instanceof PhotoDroppedError)
      throw request.signal.reason
    throw new PhotoLoadError('Unable to load the photo', { cause })
  } finally {
    clearTimeout(timer)
  }
}

/** Stops a download nobody needs. A photo that has loaded is kept. */
export function dropPhoto() {
  if (!current?.loading) return
  current.request.abort(new PhotoDroppedError())
  current = null
}

/** Forgets everything about the photo, for another resume or a sign-out. */
export function forgetPhoto() {
  dropPhoto()
  current = failed = null
}

export async function photoAsBase64(url: string): Promise<string> {
  retryPhoto()
  const bytes = await loadPhoto(url)
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}
