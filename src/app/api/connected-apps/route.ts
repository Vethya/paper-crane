import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { parseBody } from '@/lib/apiValidation'
import { RemoveAppSchema } from '@/lib/apiSchemas'
import { removeApp } from '@/lib/services/connectedApps'

export async function DELETE(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await parseBody(request, RemoveAppSchema)
  if (error) return error

  await removeApp(session.user.id, data.clientId)
  return new NextResponse(null, { status: 204 })
}
