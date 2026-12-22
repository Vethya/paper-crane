import { randomUUID } from 'node:crypto'
import { BlobNotFoundError, copy, del, get, put } from '@vercel/blob'
import { env } from '@/env'

// Photos live in a private Vercel Blob store. A file never changes: each
// upload or copy gets a new ID, and the resume's photoId says which is current.
const key = (userId: string, photoId: string) =>
  `photos/${userId}/${photoId}.jpg`

// The SDK retries for minutes during an outage, so stop it after 10 seconds.
// AbortSignal.timeout does not work here: the SDK retries its TimeoutError.
function options() {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), 10_000).unref()
  return {
    access: 'private' as const,
    // Without a token the SDK uses BLOB_STORE_ID and Vercel's own credentials.
    token: env.BLOB_READ_WRITE_TOKEN || undefined,
    abortSignal: controller.signal
  }
}

export const photosEnabled = () =>
  Boolean(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID)

/** Stores a new file and returns its photo ID. */
export async function savePhoto(userId: string, jpeg: Buffer) {
  const photoId = randomUUID()
  await put(key(userId, photoId), jpeg, {
    ...options(),
    contentType: 'image/jpeg'
  })
  return photoId
}

/** Returns null when the file is missing, and throws when the store is down. */
export async function readPhoto(userId: string, photoId: string) {
  if (!photosEnabled()) return null
  return (await get(key(userId, photoId), options()))?.stream ?? null
}

/** Returns the copy's photo ID, or null when there is no file to copy. */
export async function copyPhoto(userId: string, photoId: string) {
  if (!photosEnabled()) return null
  const copyId = randomUUID()
  try {
    await copy(key(userId, photoId), key(userId, copyId), {
      ...options(),
      contentType: 'image/jpeg'
    })
    return copyId
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null
    throw error
  }
}

/** Never throws: nothing points at the file any more, so a leftover is unused. */
export async function deletePhoto(userId: string, photoId: string) {
  try {
    await del(key(userId, photoId), options())
  } catch (error) {
    console.error(`[photo] Unused file left in storage: ${photoId}`, error)
  }
}
