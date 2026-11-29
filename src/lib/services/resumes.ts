import type { z } from 'zod'
import { connectDB } from '@/db'
import { Resume } from '@/db/models/resume'
import type { CreateResumeSchema, UpdateResumeSchema } from '@/lib/apiSchemas'
import { newerWriteFilter, parseWriter } from '@/lib/contentWriter'

export async function listResumes(userId: string) {
  await connectDB()
  return Resume.find({ userId }, { content: 0 }).sort({ updatedAt: -1 }).lean()
}

export async function getResume(userId: string, id: string) {
  await connectDB()
  return Resume.findOne({ _id: id, userId }).lean()
}

export async function createResume(
  userId: string,
  input: z.infer<typeof CreateResumeSchema>
) {
  await connectDB()
  const resume = await Resume.create({
    userId,
    title: input.title,
    templateId: '1',
    content: input.content ?? {
      headings: {},
      sections: [
        'profile',
        'education',
        'work',
        'skills',
        'projects',
        'awards'
      ],
      selectedTemplate: 1
    }
  })
  return { _id: resume._id, title: resume.title }
}

export async function updateResume(
  userId: string,
  id: string,
  input: z.infer<typeof UpdateResumeSchema>
) {
  await connectDB()
  const writer = input.content ? parseWriter(input.writer) : null
  const resume = await Resume.findOneAndUpdate(
    { _id: id, userId, ...(writer && newerWriteFilter(writer)) },
    {
      $set: {
        ...(input.content && { content: input.content }),
        ...(writer && { contentWriter: writer }),
        ...(input.title && { title: input.title }),
        ...(input.tags && { tags: input.tags })
      }
    },
    { new: true, select: { content: 0 } }
  ).lean()

  if (resume) return { status: 'ok' as const, resume }
  // A newer save from the same page already landed, so ignore this one.
  if (writer && (await Resume.exists({ _id: id, userId })))
    return { status: 'stale' as const }
  return { status: 'not_found' as const }
}

export async function deleteResume(userId: string, id: string) {
  await connectDB()
  return Boolean(await Resume.findOneAndDelete({ _id: id, userId }))
}
