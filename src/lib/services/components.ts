import type { z } from 'zod'
import { connectDB } from '@/db'
import { ResumeComponent } from '@/db/models/resumeComponent'
import type { ComponentBodySchema } from '@/lib/apiSchemas'
import {
  getComponentFingerprint,
  isComponentType,
  validateComponentContent
} from '@/lib/resumeComponents'

type ComponentInput = z.infer<typeof ComponentBodySchema>

function findDuplicate(
  userId: string,
  fingerprint: string,
  excludeId?: string
) {
  return ResumeComponent.findOne({
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    userId,
    fingerprint
  }).lean()
}

export async function listComponents(userId: string, type: string | null) {
  await connectDB()
  if (type && !isComponentType(type)) return { status: 'invalid_type' as const }

  const components = await ResumeComponent.find({
    userId,
    ...(isComponentType(type) ? { type } : {})
  })
    .sort({ updatedAt: -1 })
    .lean()
  return { status: 'ok' as const, components }
}

export async function getComponent(userId: string, id: string) {
  await connectDB()
  return ResumeComponent.findOne({ _id: id, userId }).lean()
}

export async function createComponent(userId: string, input: ComponentInput) {
  const { type, content } = input
  if (!isComponentType(type)) return { status: 'invalid_type' as const }

  const error = validateComponentContent(type, content)
  if (error) return { status: 'invalid_content' as const, error }

  await connectDB()
  const fingerprint = getComponentFingerprint(type, content)
  const duplicate = await findDuplicate(userId, fingerprint)
  if (duplicate)
    return { status: 'duplicate' as const, duplicateId: duplicate._id }

  const component = await ResumeComponent.create({
    userId,
    type,
    content,
    fingerprint
  })
  return { status: 'created' as const, component }
}

export async function updateComponent(
  userId: string,
  id: string,
  input: ComponentInput
) {
  const { type, content } = input
  await connectDB()
  const component = await ResumeComponent.findOne({ _id: id, userId })
  if (!component) return { status: 'not_found' as const }
  if (type !== undefined && (!isComponentType(type) || type !== component.type))
    return { status: 'type_locked' as const }

  const error = validateComponentContent(component.type, content)
  if (error) return { status: 'invalid_content' as const, error }

  const fingerprint = getComponentFingerprint(component.type, content)
  const duplicate = await findDuplicate(userId, fingerprint, id)
  if (duplicate)
    return { status: 'duplicate' as const, duplicateId: duplicate._id }

  component.content = content
  component.fingerprint = fingerprint
  await component.save()
  return { status: 'ok' as const, component }
}

export async function deleteComponent(userId: string, id: string) {
  await connectDB()
  return Boolean(await ResumeComponent.findOneAndDelete({ _id: id, userId }))
}
