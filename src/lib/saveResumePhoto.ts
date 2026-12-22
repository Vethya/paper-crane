import { ApiError } from './queries'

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
