import type { z } from 'zod'
import { connectDB } from '@/db'
import { Resume } from '@/db/models/resume'
import { Tag } from '@/db/models/tag'
import type { CreateTagSchema, UpdateTagSchema } from '@/lib/apiSchemas'

export async function listTags(userId: string) {
  await connectDB()
  return Tag.find({ userId }).lean()
}

export async function createTag(
  userId: string,
  input: z.infer<typeof CreateTagSchema>
) {
  await connectDB()
  return Tag.create({ userId, name: input.name, color: input.color })
}

export async function updateTag(
  userId: string,
  id: string,
  input: z.infer<typeof UpdateTagSchema>
) {
  const mongoose = await connectDB()
  const tag = await Tag.findOne({ _id: id, userId })
  if (!tag) return null

  const oldName = tag.name
  const dbSession = await mongoose.startSession()
  try {
    dbSession.startTransaction()
    if (input.name !== undefined) tag.name = input.name
    if (input.color !== undefined) tag.color = input.color
    await tag.save({ session: dbSession })

    // If renamed, update the string in all resumes that used the old name
    if (input.name !== undefined && input.name !== oldName) {
      await Resume.updateMany(
        { userId, tags: oldName },
        { $set: { 'tags.$': input.name } },
        { session: dbSession }
      )
    }

    await dbSession.commitTransaction()
  } catch (err) {
    await dbSession.abortTransaction()
    throw err
  } finally {
    dbSession.endSession()
  }

  return tag
}

export async function deleteTag(userId: string, id: string) {
  const mongoose = await connectDB()
  const dbSession = await mongoose.startSession()
  try {
    dbSession.startTransaction()
    const tag = await Tag.findOneAndDelete(
      { _id: id, userId },
      { session: dbSession }
    )
    if (!tag) {
      await dbSession.abortTransaction()
      return false
    }

    // Remove the tag name from all resumes
    await Resume.updateMany(
      { userId },
      { $pull: { tags: tag.name } },
      { session: dbSession }
    )
    await dbSession.commitTransaction()
    return true
  } catch (err) {
    await dbSession.abortTransaction()
    throw err
  } finally {
    dbSession.endSession()
  }
}
