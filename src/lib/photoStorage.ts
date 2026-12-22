import { randomUUID } from 'node:crypto'
import { BlobNotFoundError, copy, del, get, put } from '@vercel/blob'
import type { GetCommandOptions } from '@vercel/blob'
import { env } from '@/env'

// Photos live in a private Vercel Blob store. A file never changes: each
// upload or copy gets a new ID, and the resume's photoId says which is current.
const key = (userId: string, photoId: string) =>
  `photos/${userId}/${photoId}.jpg`

const TIME_LIMIT = 5_000

/**
 * Runs one SDK call with a time limit. In an outage the SDK retries for about
 * 17 minutes, and it notices an abort only at its next attempt, so this stops
 * waiting by itself. The abort then ends the attempts left behind.
 */
function limited<T>(call: (options: GetCommandOptions) => Promise<T>) {
  const controller = new AbortController()
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort()
      reject(new Error('Photo storage did not answer in time'))
    }, TIME_LIMIT)
    call({
      access: 'private',
      // Without a token the SDK uses BLOB_STORE_ID and Vercel's own credentials.
      token: env.BLOB_READ_WRITE_TOKEN || undefined,
      abortSignal: controller.signal
    })
      .then(resolve, reject)
      .finally(() => clearTimeout(timer))
  })
}

export const photosEnabled = () =>
  Boolean(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID)

/** Handles a failure: names the file that may now be unused, then rethrows. */
export const logUnused = (photoId?: string | null) => (error: unknown) => {
  if (photoId)
    console.error(`[photo] Storage may hold an unused file: ${photoId}`)
  throw error
}

/** Stores a new file and returns its photo ID. */
export async function savePhoto(userId: string, jpeg: Buffer) {
  const photoId = randomUUID()
  await limited(
    (options) =>
      put(key(userId, photoId), jpeg, { ...options, contentType: 'image/jpeg' })
    // The store may still have saved it, for example after the time limit.
  ).catch(logUnused(photoId))
  return photoId
}

/** Returns null when the file is missing, and throws when the store is down. */
export async function readPhoto(userId: string, photoId: string) {
  if (!photosEnabled()) return null
  // Read it all here: a stalled or cut download must fail, not reach the page.
  return limited(async (options) => {
    const file = await get(key(userId, photoId), options)
    return file?.stream ? new Response(file.stream).arrayBuffer() : null
  })
}

/** Returns the copy's photo ID, or null when there is no file to copy. */
export async function copyPhoto(userId: string, photoId: string) {
  if (!photosEnabled()) return null
  const copyId = randomUUID()
  try {
    await limited((options) =>
      copy(key(userId, photoId), key(userId, copyId), {
        ...options,
        contentType: 'image/jpeg'
      })
    )
    return copyId
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null
    return logUnused(copyId)(error)
  }
}

/** Never throws: nothing points at the file any more, so a leftover is unused. */
export async function deletePhoto(userId: string, photoId: string) {
  try {
    await limited((options) => del(key(userId, photoId), options))
  } catch (error) {
    console.error(`[photo] Unused file left in storage: ${photoId}`, error)
  }
}
