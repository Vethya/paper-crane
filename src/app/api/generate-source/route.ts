import { buildSourceZip } from '../../../lib/sourceZip'
import { FormValues } from '../../../types'
import { badRequest, parseBody } from '../../../lib/apiValidation'
import { SourceZipSchema } from '../../../lib/apiSchemas'
import { isJpeg } from '../../../lib/templates/photo'

// A photo takes up to 400 KB as base64, and the text of a resume far less.
const MAX_BODY_BYTES = 1_000_000

// No session check: the ZIP is built only from the request body, and guests
// can use the generator too.
export async function POST(request: Request) {
  const { data, error } = await parseBody(
    request,
    SourceZipSchema,
    MAX_BODY_BYTES
  )
  if (error) return error
  const { photo: encoded, ...values } = data
  const photo = encoded ? Buffer.from(encoded, 'base64') : undefined
  if (photo && !isJpeg(photo)) return badRequest('photo: must be a JPEG')
  try {
    // The schema allows nulls in text fields, as the raw body did before.
    const buffer = await buildSourceZip(values as FormValues, undefined, photo)
    return new Response(new Uint8Array(buffer), {
      headers: {
        'content-type': 'application/zip',
        'content-disposition': 'attachment; filename="resume.zip"'
      }
    })
  } catch (err) {
    console.error('[generate-source] Error generating ZIP:', err)
    return new Response('Failed to generate source', { status: 500 })
  }
}
