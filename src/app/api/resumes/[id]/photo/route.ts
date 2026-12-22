import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { badRequest, invalidId, readBytes, tooLarge } from '@/lib/apiValidation'
import { getResumePhoto, setResumePhoto } from '@/lib/services/resumes'
import { photosEnabled } from '@/lib/photoStorage'
import { MAX_PHOTO_BYTES, isJpeg } from '@/lib/templates/photo'

type Context = { params: Promise<{ id: string }> }

const unauthorized = () =>
  NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
const notFound = () =>
  NextResponse.json({ error: 'Not found' }, { status: 404 })

function unavailable(error: unknown) {
  console.error('[photo] Storage failed:', error)
  return NextResponse.json(
    { error: 'Photo storage is unavailable' },
    { status: 503 }
  )
}

export async function GET(request: NextRequest, { params }: Context) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) return unauthorized()

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  try {
    const photo = await getResumePhoto(session.user.id, id)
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
export async function PUT(request: NextRequest, { params }: Context) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) return unauthorized()

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  if (!photosEnabled())
    return NextResponse.json(
      { error: 'Photo storage is not set up' },
      { status: 503 }
    )

  const photo = await readBytes(request, MAX_PHOTO_BYTES)
  if (!photo) return tooLarge('The photo must be 300 KB or smaller')
  if (!isJpeg(photo)) return badRequest('The photo must be a JPEG')

  try {
    const result = await setResumePhoto(session.user.id, id, photo)
    return result ? NextResponse.json(result) : notFound()
  } catch (error) {
    return unavailable(error)
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) return unauthorized()

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  const result = await setResumePhoto(session.user.id, id, null)
  return result ? new NextResponse(null, { status: 204 }) : notFound()
}
