import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { parseBody } from '@/lib/apiValidation'
import { ComponentBodySchema } from '@/lib/apiSchemas'
import { createComponent, listComponents } from '@/lib/services/components'

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await listComponents(
    session.user.id,
    request.nextUrl.searchParams.get('type')
  )
  if (result.status === 'invalid_type') {
    return NextResponse.json(
      { error: 'Invalid component type' },
      { status: 400 }
    )
  }

  return NextResponse.json(result.components)
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await parseBody(request, ComponentBodySchema)
  if (error) return error

  const result = await createComponent(session.user.id, data)
  if (result.status === 'invalid_type') {
    return NextResponse.json(
      { error: 'Invalid component type' },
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

  return NextResponse.json(result.component, { status: 201 })
}
