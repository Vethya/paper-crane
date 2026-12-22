import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { badRequest, invalidId, readBytes, tooLarge } from '@/lib/apiValidation'
import { getResumePhoto, setResumePhoto } from '@/lib/services/resumes'
import { photosEnabled } from '@/lib/photoStorage'
import { MAX_PHOTO_BYTES, isJpeg } from '@/lib/templates/photo'

type Context = { params: Promise<{ id: string }> }

const fail = (status: number, error: string) =>
  NextResponse.json({ error }, { status })
const notFound = () => fail(404, 'Not found')

/** Returns the user and resume IDs, or the response that refuses the request. */
async function authorize(request: NextRequest, { params }: Context) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) return fail(401, 'Unauthorized')

  const { id } = await params
  return invalidId(id) ?? { userId: session.user.id, id }
}

function unavailable(error: unknown) {
  console.error('[photo] Storage failed:', error)
  return fail(503, 'Photo storage is unavailable')
}

export async function GET(request: NextRequest, context: Context) {
  const ids = await authorize(request, context)
  if (ids instanceof Response) return ids

  try {
    const photo = await getResumePhoto(ids.userId, ids.id)
    if (!photo) return notFound()
    return new Response(photo, {
      headers: {
        'content-type': 'image/jpeg',
        'x-content-type-options': 'nosniff',
        // A personal photo should not outlive the session on a shared computer.
        'cache-control': 'private, no-store'
      }
    })
  } catch (error) {
    return unavailable(error)
  }
}

/** Stores the raw JPEG in the request body as the resume's photo. */
export async function PUT(request: NextRequest, context: Context) {
  const ids = await authorize(request, context)
  if (ids instanceof Response) return ids

  if (!photosEnabled()) return fail(503, 'Photo storage is not set up')

  const photo = await readBytes(request, MAX_PHOTO_BYTES)
  if (!photo) return tooLarge('The photo must be 300 KB or smaller')
  if (!isJpeg(photo)) return badRequest('The photo must be a JPEG')

  try {
    const result = await setResumePhoto(ids.userId, ids.id, photo)
    return result ? NextResponse.json(result) : notFound()
  } catch (error) {
    return unavailable(error)
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  const ids = await authorize(request, context)
  if (ids instanceof Response) return ids

  const result = await setResumePhoto(ids.userId, ids.id, null)
  return result ? new NextResponse(null, { status: 204 }) : notFound()
}
