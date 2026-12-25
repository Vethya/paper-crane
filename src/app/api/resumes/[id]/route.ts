import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { invalidId, parseBody } from '@/lib/apiValidation'
import { UpdateResumeSchema } from '@/lib/apiSchemas'
import {
  deleteResume,
  getResume,
  getResumeVersion,
  updateResume
} from '@/lib/services/resumes'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  if (new URL(request.url).searchParams.get('fields') === 'version') {
    const version = await getResumeVersion(session.user.id, id)
    if (version === null)
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ version })
  }
  const resume = await getResume(session.user.id, id)
  if (!resume) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json(resume)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  const { data: body, error } = await parseBody(request, UpdateResumeSchema)
  if (error) return error

  const result = await updateResume(session.user.id, id, body)
  if (result.status === 'stale') return NextResponse.json({ stale: true })
  if (result.status === 'not_found')
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (result.status === 'conflict')
    return NextResponse.json(
      { conflict: true, version: result.version },
      { status: 409 }
    )

  return NextResponse.json(result.resume)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  if (!(await deleteResume(session.user.id, id))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return new NextResponse(null, { status: 204 })
}
