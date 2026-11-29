import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { invalidId, parseBody } from '@/lib/apiValidation'
import { UpdateTagSchema } from '@/lib/apiSchemas'
import { deleteTag, updateTag } from '@/lib/services/tags'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  const { data, error } = await parseBody(request, UpdateTagSchema)
  if (error) return error

  const tag = await updateTag(session.user.id, id, data)
  if (!tag) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json(tag)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const badId = invalidId(id)
  if (badId) return badId

  if (!(await deleteTag(session.user.id, id)))
    return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return new NextResponse(null, { status: 204 })
}
