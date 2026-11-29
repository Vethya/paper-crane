import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { parseBody } from '@/lib/apiValidation'
import { CreateResumeSchema } from '@/lib/apiSchemas'
import { createResume, listResumes } from '@/lib/services/resumes'

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const resumes = await listResumes(session.user.id)

  return NextResponse.json(resumes)
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data, error } = await parseBody(request, CreateResumeSchema)
  if (error) return error

  const resume = await createResume(session.user.id, data)

  return NextResponse.json(
    { _id: resume._id, title: resume.title },
    { status: 201 }
  )
}
