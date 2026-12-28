import type { z } from 'zod'
import { connectDB } from '@/db'
import { Resume, type IResume } from '@/db/models/resume'
import { ResumeComponent } from '@/db/models/resumeComponent'
import type { CreateResumeSchema, UpdateResumeSchema } from '@/lib/apiSchemas'
import { isComponentType } from '@/lib/resumeComponents'
import {
  newerWriteFilter,
  parseWriter,
  type ContentWriter
} from '@/lib/contentWriter'
import {
  copyPhoto,
  deletePhoto,
  logUnused,
  readPhoto,
  savePhoto
} from '@/lib/photoStorage'
import { resumePreview } from '@/lib/resumePreview'

// `content: 0` cannot be combined with nested content paths, so this names the
// fields to keep. It leaves out the long text, like highlights.
const listProjection = {
  userId: 1,
  title: 1,
  tags: 1,
  templateId: 1,
  contentWriter: 1,
  version: 1,
  createdAt: 1,
  updatedAt: 1,
  'content.basics.name': 1,
  'content.basics.email': 1,
  'content.basics.location.address': 1,
  'content.headings': 1,
  'content.work.position': 1,
  'content.work.company': 1,
  'content.skills.keywords': 1,
  'content.projects.name': 1,
  // Not the top-level templateId: that one is always '1' on new resumes.
  'content.selectedTemplate': 1
}

export async function listResumes(userId: string) {
  await connectDB()
  // Mongoose cannot type nested projections, so this names the shape.
  const resumes = await Resume.find({ userId }, listProjection)
    .sort({ updatedAt: -1 })
    .lean<
      (Pick<
        IResume,
        | '_id'
        | 'userId'
        | 'title'
        | 'tags'
        | 'templateId'
        | 'contentWriter'
        | 'version'
        | 'createdAt'
        | 'updatedAt'
      > & { content?: Parameters<typeof resumePreview>[0] })[]
    >()
  return resumes.map(({ content, ...resume }) => ({
    ...resume,
    preview: resumePreview(content)
  }))
}

export async function getResume(userId: string, id: string) {
  await connectDB()
  return Resume.findOne({ _id: id, userId }).lean()
}

// The editor polls this to notice changes made elsewhere, so read one field.
export async function getResumeVersion(userId: string, id: string) {
  await connectDB()
  const resume = await Resume.findOne(
    { _id: id, userId },
    { version: 1 }
  ).lean()
  return resume ? storedVersion(resume) : null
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

// Version 0 also matches documents saved before this field existed.
function versionClause(baseVersion: number) {
  if (baseVersion === 0)
    return { $or: [{ version: 0 }, { version: { $exists: false } }] }
  return { version: baseVersion }
}

function updateFilter(
  userId: string,
  id: string,
  writer: ContentWriter | null,
  baseVersion: number | undefined
) {
  const idFilter = { _id: id, userId }
  const writerClause = writer ? newerWriteFilter(writer) : null
  const versionMatch =
    baseVersion === undefined ? null : versionClause(baseVersion)
  if (writerClause && versionMatch)
    return { ...idFilter, $and: [writerClause, versionMatch] }
  if (writerClause) return { ...idFilter, ...writerClause }
  if (versionMatch) return { ...idFilter, ...versionMatch }
  return idFilter
}

function storedVersion(resume: { version?: number }) {
  return typeof resume.version === 'number' ? resume.version : 0
}

function newerSaveWon(
  stored: { id: string; revision: number } | undefined,
  writer: ContentWriter
) {
  return (
    !!stored && stored.id === writer.id && stored.revision >= writer.revision
  )
}

export async function updateResume(
  userId: string,
  id: string,
  input: z.infer<typeof UpdateResumeSchema>
) {
  await connectDB()
  const writer = input.content ? parseWriter(input.writer) : null
  const resume = await Resume.findOneAndUpdate(
    updateFilter(userId, id, writer, input.baseVersion),
    {
      $set: {
        ...(input.content && { content: input.content }),
        ...(writer && { contentWriter: writer }),
        ...(input.title && { title: input.title }),
        ...(input.tags && { tags: input.tags })
      },
      // Only content saves bump the version. A content save never writes the
      // title or tags, so their changes cannot be overwritten by a stale form.
      ...(input.content && { $inc: { version: 1 } })
    },
    { new: true, select: { content: 0 } }
  ).lean()

  if (resume) return { status: 'ok' as const, resume }
  return unmatched(userId, id, writer, input.baseVersion)
}

// A miss is: no such resume, a newer save from this same page, then a
// version someone else advanced.
async function unmatched(
  userId: string,
  id: string,
  writer: ContentWriter | null,
  baseVersion: number | undefined
) {
  if (baseVersion === undefined) {
    if (writer && (await Resume.exists({ _id: id, userId })))
      return { status: 'stale' as const }
    return { status: 'not_found' as const }
  }

  const current = await Resume.findOne({ _id: id, userId }).lean()
  if (!current) return { status: 'not_found' as const }
  if (writer && newerSaveWon(current.contentWriter, writer))
    return { status: 'stale' as const }
  const version = storedVersion(current)
  if (version !== baseVersion) return { status: 'conflict' as const, version }
  return { status: 'not_found' as const }
}

export async function deleteResume(userId: string, id: string) {
  await connectDB()
  const resume = await Resume.findOneAndDelete({ _id: id, userId }).lean()
  if (resume?.photoId) await deletePhoto(userId, resume.photoId)
  return Boolean(resume)
}

// Only these keys are written under content.headings, so a dotted path cannot escape.
const CONTENT_KEYS = [
  'basics',
  'work',
  'education',
  'skills',
  'projects',
  'awards'
] as const

type ContentKey = (typeof CONTENT_KEYS)[number]

// MongoDB cannot write inside or push onto a null section, which imports
// can store. The filter only matches null or missing, so this never loses data.
export const replaceNull = (
  userId: string,
  id: string,
  path: string,
  empty: object
) =>
  Resume.updateOne(
    { _id: id, userId, [path]: null },
    { $set: { [path]: empty } }
  )

export async function updateResumeFields(
  userId: string,
  id: string,
  input: {
    title?: string
    tags?: string[]
    sections?: string[]
    selectedTemplate?: number
    headings?: Partial<Record<ContentKey, string | number | null>>
  }
) {
  await connectDB()
  const $set: Record<string, unknown> = {}
  if (input.title !== undefined) $set.title = input.title
  if (input.tags !== undefined) $set.tags = input.tags
  if (input.sections !== undefined) $set['content.sections'] = input.sections
  if (input.selectedTemplate !== undefined)
    $set['content.selectedTemplate'] = input.selectedTemplate
  let headingsChanged = false
  for (const key of CONTENT_KEYS) {
    const value = input.headings?.[key]
    if (value === undefined) continue
    $set[`content.headings.${key}`] = value
    headingsChanged = true
  }
  // Title and tags leave version alone. Content fields bump it so an open editor conflicts.
  const bumpsVersion =
    input.sections !== undefined ||
    input.selectedTemplate !== undefined ||
    headingsChanged
  if (headingsChanged) await replaceNull(userId, id, 'content.headings', {})
  const resume = await Resume.findOneAndUpdate(
    { _id: id, userId },
    { $set, ...(bumpsVersion && { $inc: { version: 1 } }) },
    { new: true, select: { content: 0 } }
  ).lean()
  if (!resume) return { status: 'not_found' as const }
  return { status: 'ok' as const, resume }
}

export async function updateResumeSection(
  userId: string,
  id: string,
  section: ContentKey,
  value: unknown
) {
  await connectDB()
  const resume = await Resume.findOneAndUpdate(
    { _id: id, userId },
    { $set: { [`content.${section}`]: value }, $inc: { version: 1 } },
    { new: true, select: { content: 0 } }
  ).lean()
  if (!resume) return { status: 'not_found' as const }
  return { status: 'ok' as const, resume }
}

export async function duplicateResume(
  userId: string,
  id: string,
  title?: string
) {
  await connectDB()
  const source = await Resume.findOne({ _id: id, userId }).lean()
  if (!source) return null
  // Its own file, so deleting one resume cannot break the other.
  const photoId = source.photoId && (await copyPhoto(userId, source.photoId))
  const resume = await Resume.create({
    userId,
    title: title ?? `${source.title} (copy)`,
    tags: source.tags ?? [],
    templateId: source.templateId,
    content: source.content,
    ...(photoId && { photoId })
  }).catch(logUnused(photoId))
  return { _id: resume._id, title: resume.title }
}

/** Returns the photo, or returns null when there is none. */
export async function getResumePhoto(userId: string, id: string) {
  await connectDB()
  const resume = await Resume.findOne({ _id: id, userId }, 'photoId').lean()
  return resume?.photoId ? readPhoto(userId, resume.photoId) : null
}

// Save the new file, point the resume at it, then delete the old file. Any
// failure can only leave an unused file, never a resume with a missing photo.
// Photo changes leave version alone: a content save never writes photoId, so
// an open editor has nothing to conflict with.
export async function setResumePhoto(
  userId: string,
  id: string,
  photo: Buffer | null
) {
  await connectDB()
  const filter = { _id: id, userId }
  if (photo && !(await Resume.exists(filter))) return null
  const photoId = photo ? await savePhoto(userId, photo) : null
  // Returns the resume as it was, so of two uploads at once, each deletes only
  // the file it replaced. If this throws, the write may still have happened,
  // so the new file stays.
  const before = await Resume.findOneAndUpdate(
    filter,
    photoId ? { $set: { photoId } } : { $unset: { photoId: 1 } },
    { select: { photoId: 1 } }
  )
    .lean()
    .catch(logUnused(photoId))
  const unused = before ? before.photoId : photoId
  if (unused) await deletePhoto(userId, unused)
  return before ? { photoId } : null
}

// Copy one library entry onto the resume in a single update. $push leaves
// concurrent edits to other sections in place, and $inc makes an open
// editor's next save conflict instead of overwriting this copy.
export async function addComponentToResume(
  userId: string,
  resumeId: string,
  componentId: string,
  position?: number
) {
  await connectDB()
  const component = await ResumeComponent.findOne({
    _id: componentId,
    userId
  }).lean()
  if (!component) return { status: 'component_not_found' as const }
  if (!isComponentType(component.type))
    return { status: 'invalid_type' as const }

  const copy = structuredClone(component.content)
  // MongoDB applies $position only when the pushed value is an $each list.
  const pushed =
    position === undefined ? copy : { $each: [copy], $position: position }
  await replaceNull(userId, resumeId, `content.${component.type}`, [])
  const resume = await Resume.findOneAndUpdate(
    { _id: resumeId, userId },
    {
      $push: { [`content.${component.type}`]: pushed },
      $inc: { version: 1 }
    },
    { new: true, select: { content: 0 } }
  ).lean()
  if (!resume) return { status: 'resume_not_found' as const }
  return {
    status: 'ok' as const,
    type: component.type,
    version: storedVersion(resume)
  }
}
