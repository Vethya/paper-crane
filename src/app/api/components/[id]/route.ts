import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { invalidId, parseBody } from '@/lib/apiValidation'
import { ComponentBodySchema } from '@/lib/apiSchemas'
import { deleteComponent, updateComponent } from '@/lib/services/components'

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

  const { data, error } = await parseBody(request, ComponentBodySchema)
  if (error) return error

  const result = await updateComponent(session.user.id, id, data)
  if (result.status === 'not_found') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (result.status === 'type_locked') {
    return NextResponse.json(
      { error: 'Component type cannot be changed' },
      { status: 400 }
    )
  }
  if (result.status === 'invalid_content') {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }
  if (result.status === 'duplicate') {
    return NextResponse.json(
      { error: 'Duplicate component', duplicateId: result.duplicateId },
      { status: 409 }
    )
  }

  return NextResponse.json(result.component)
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

  if (!(await deleteComponent(session.user.id, id))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return new NextResponse(null, { status: 204 })
}
