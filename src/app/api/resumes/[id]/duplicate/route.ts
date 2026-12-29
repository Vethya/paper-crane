import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { invalidId } from '@/lib/apiValidation'
import { duplicateResume } from '@/lib/services/resumes'

// Copies the saved resume. The copy is named "<title> (copy)".
export async function POST(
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

  const resume = await duplicateResume(session.user.id, id)
  if (!resume) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json(resume, { status: 201 })
}
