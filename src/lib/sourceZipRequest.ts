import type { FormValues } from '@/types'
import { photoAsBase64 } from './resumePhoto'
import { supportsPhoto } from './templates/photo'

/**
 * Asks the server for the LaTeX source ZIP. A photo that cannot be loaded is
 * left out, and `missingPhoto` says so.
 */
export async function requestSourceZip(
  { basics, ...values }: FormValues,
  photoUrl: string | null
) {
  const wanted = supportsPhoto(values.selectedTemplate) && photoUrl
  const photo = wanted
    ? await photoAsBase64(wanted).catch(() => undefined)
    : undefined
  const response = await fetch('/api/generate-source', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...values,
      // An imported image can be a large data URI, and the ZIP never uses it.
      basics: basics && { ...basics, image: undefined },
      photo
    })
  })
  if (!response.ok) throw new Error('LaTeX generation failed')
  return { zip: await response.blob(), missingPhoto: !!wanted && !photo }
}
