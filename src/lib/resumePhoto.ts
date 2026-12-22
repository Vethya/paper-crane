import { ApiError } from './queries'

export const resumePhotoUrl = (id: string, photoId?: string | null) =>
  photoId ? `/api/resumes/${id}/photo?v=${photoId}` : null

export async function photoAsBase64(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new ApiError(response.status)
  const bytes = new Uint8Array(await response.arrayBuffer())
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}
