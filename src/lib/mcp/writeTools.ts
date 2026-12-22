import { requireScopes, type McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import {
  CreateResumeSchema,
  CreateTagSchema,
  ResumeContentSchema,
  UpdateResumeSchema
} from '@/lib/apiSchemas'
import {
  createResume,
  deleteResume,
  duplicateResume,
  updateResumeFields,
  updateResumeSection
} from '@/lib/services/resumes'
import { createTag, listTags } from '@/lib/services/tags'
import { TEMPLATES } from '@/lib/templates/constants'
import { resumeId } from './readTools'
import { editorUrl, fail, ok } from './results'

const canWrite = requireScopes('resumes:write')

function marks(destructive: boolean, idempotent: boolean) {
  return {
    readOnlyHint: false,
    destructiveHint: destructive,
    idempotentHint: idempotent,
    openWorldHint: false
  }
}

// Content fields are optional and nullable. A write needs the inner schema,
// so basics is an object and the other sections are arrays.
function present<T extends z.ZodType>(schema: z.ZodOptional<z.ZodNullable<T>>) {
  return schema.unwrap().unwrap()
}

const content = ResumeContentSchema.shape
const LAST_TEMPLATE = Math.max(...TEMPLATES)
const selectedTemplate = present(content.selectedTemplate)
  .min(1)
  .max(LAST_TEMPLATE)

function sectionInput<const S extends string>(section: S, value: z.ZodType) {
  return z.object({ id: resumeId, section: z.literal(section), value })
}

const updateResumeInput = z
  .object({
    id: resumeId,
    title: UpdateResumeSchema.shape.title.describe('New title'),
    tags: UpdateResumeSchema.shape.tags.describe('Existing tag names'),
    sections: present(content.sections).optional().describe('Section order'),
    selectedTemplate: selectedTemplate
      .optional()
      .describe(`Template 1 to ${LAST_TEMPLATE}`),
    headings: present(content.headings)
      .optional()
      .describe('Heading keys to set')
  })
  .refine(
    (patch) =>
      patch.title !== undefined ||
      patch.tags !== undefined ||
      patch.sections !== undefined ||
      patch.selectedTemplate !== undefined ||
      Object.keys(patch.headings ?? {}).length > 0,
    'Provide title, tags, sections, selectedTemplate or headings.'
  )

const updateSectionInput = z.discriminatedUnion('section', [
  sectionInput('basics', present(content.basics)),
  sectionInput('work', present(content.work)),
  sectionInput('education', present(content.education)),
  sectionInput('skills', present(content.skills)),
  sectionInput('projects', present(content.projects)),
  sectionInput('awards', present(content.awards))
])

const duplicateResumeInput = z.object({
  id: resumeId,
  title: CreateResumeSchema.shape.title.optional().describe('Copy title')
})

function missingResume(id: string) {
  return fail(`No resume with ID ${id}.`)
}

function resumeResult(resume: {
  _id: unknown
  title: string
  version?: number
}) {
  return {
    id: String(resume._id),
    title: resume.title,
    ...(typeof resume.version === 'number' && { version: resume.version }),
    url: editorUrl(resume._id)
  }
}

/** Tools that create and change the signed-in user's resumes and tags. */
export function registerWriteTools(server: McpServer, userId: string) {
  server.registerTool(
    'create_resume',
    {
      title: 'Create resume',
      description:
        'Create a resume. title is required. content, when sent, is the whole new resume: basics, work, education, skills, projects, awards, headings, section order and template. Omitted content starts empty with the default section order and template 1. Does not change an existing resume. Returns the new id, title and editor url.',
      inputSchema: CreateResumeSchema,
      annotations: marks(false, false),
      scopeChallenge: canWrite
    },
    async (input) => ok(resumeResult(await createResume(userId, input)))
  )

  server.registerTool(
    'update_resume',
    {
      title: 'Update resume',
      description: `Change a resume title, tags, section order, template or headings. Send only the fields to change. Title and tags are metadata and do not bump the content version. tags replaces the tag list; every name must already exist (list_tags). sections replaces the section order (profile, education, work, skills, projects, awards). profile is the basics block. selectedTemplate is an integer from 1 to ${LAST_TEMPLATE}. headings writes only the included keys (basics, work, education, awards, skills, projects). sections, selectedTemplate and headings are content: each is stored with an atomic field update and the version is bumped so an open editor reloads instead of saving over the change. Does not change basics, work, education, skills, projects or awards entries. Returns the editor url.`,
      inputSchema: updateResumeInput,
      annotations: marks(false, false),
      scopeChallenge: canWrite
    },
    async ({ id, ...fields }) => {
      if (fields.tags !== undefined) {
        const known = [
          ...new Set((await listTags(userId)).map((tag) => tag.name))
        ]
        const missing = fields.tags.filter((tag) => !known.includes(tag))
        if (missing.length > 0)
          return fail(
            `Unknown tag ${missing.length === 1 ? 'name' : 'names'}: ${missing.join(', ')}. Valid tags: ${known.join(', ') || '(none)'}.`
          )
      }
      const result = await updateResumeFields(userId, id, fields)
      if (result.status === 'not_found') return missingResume(id)
      return ok(resumeResult(result.resume))
    }
  )

  server.registerTool(
    'update_resume_section',
    {
      title: 'Update resume section',
      description:
        'Replace one whole section of a resume. Call get_resume first and send the complete new section. This replaces that section. It does not merge with entries already there. basics is an object with name, email, phone, website, summary and location. summary is one profile paragraph. location is an object with address. work entries have company, position, startDate, endDate, location and highlights. education entries have institution, area, studyType, startDate, endDate, score and location. skills entries have name and keywords. projects entries have name, description, url and keywords. awards entries have title, date, awarder and summary. Text fields are strings. Title, tags, headings, section order, template and the other sections stay as they are. Bumps the content version. Returns the editor url.',
      inputSchema: updateSectionInput,
      annotations: marks(true, false),
      scopeChallenge: canWrite
    },
    async ({ id, section, value }) => {
      const result = await updateResumeSection(userId, id, section, value)
      if (result.status === 'not_found') return missingResume(id)
      return ok({ ...resumeResult(result.resume), section })
    }
  )

  server.registerTool(
    'duplicate_resume',
    {
      title: 'Duplicate resume',
      description:
        'Copy a resume into a new one with the same tags and content. title defaults to the original title followed by " (copy)". The original resume is left unchanged. Returns the new id and editor url.',
      inputSchema: duplicateResumeInput,
      annotations: marks(false, false),
      scopeChallenge: canWrite
    },
    async ({ id, title }) => {
      const resume = await duplicateResume(userId, id, title)
      if (!resume) return missingResume(id)
      return ok(resumeResult(resume))
    }
  )

  server.registerTool(
    'delete_resume',
    {
      title: 'Delete resume',
      description:
        'Permanently delete a resume and its content. Call this only when the user explicitly asks to delete that resume. Other resumes and tags are left as they are.',
      inputSchema: z.object({ id: resumeId }),
      annotations: marks(true, true),
      scopeChallenge: canWrite
    },
    async ({ id }) => {
      if (!(await deleteResume(userId, id))) return missingResume(id)
      return ok({ id, deleted: true })
    }
  )

  server.registerTool(
    'create_tag',
    {
      title: 'Create tag',
      description:
        'Create a tag that can be attached to resumes with update_resume. color defaults to gray and is one of gray, red, orange, yellow, green, blue, purple, pink. Does not attach the tag to a resume.',
      inputSchema: CreateTagSchema,
      annotations: marks(false, false),
      scopeChallenge: canWrite
    },
    async ({ name, color }) => {
      const tag = await createTag(userId, { name, color })
      return ok({ id: String(tag._id), name: tag.name, color: tag.color })
    }
  )
}
