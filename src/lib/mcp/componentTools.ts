import mongoose from 'mongoose'
import { z } from 'zod'
import { requireScopes, type McpServer } from '@modelcontextprotocol/server'
import { ResumeContentSchema } from '@/lib/apiSchemas'
import { isComponentType } from '@/lib/resumeComponents'
import {
  createComponent,
  deleteComponent,
  getComponent,
  updateComponent
} from '@/lib/services/components'
import { addComponentToResume } from '@/lib/services/resumes'
import { resumeId } from './readTools'
import { editorUrl, fail, ok } from './results'

const writeScope = requireScopes('resumes:write')

function writeAnnotations(destructive: boolean, idempotent: boolean) {
  return {
    readOnlyHint: false,
    destructiveHint: destructive,
    idempotentHint: idempotent,
    openWorldHint: false
  }
}

// One item of a resume section. The array wrappers on ResumeContentSchema
// are what a whole section stores; a component is a single item.
const componentContent = {
  education: ResumeContentSchema.shape.education.unwrap().unwrap().element,
  work: ResumeContentSchema.shape.work.unwrap().unwrap().element,
  skills: ResumeContentSchema.shape.skills.unwrap().unwrap().element,
  projects: ResumeContentSchema.shape.projects.unwrap().unwrap().element,
  awards: ResumeContentSchema.shape.awards.unwrap().unwrap().element
}

const createComponentInput = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('education'),
    content: componentContent.education
  }),
  z.object({ type: z.literal('work'), content: componentContent.work }),
  z.object({ type: z.literal('skills'), content: componentContent.skills }),
  z.object({ type: z.literal('projects'), content: componentContent.projects }),
  z.object({ type: z.literal('awards'), content: componentContent.awards })
])

// Update does not take a type, so the input lists every section's fields.
// The handler keeps only the fields for the component's stored type.
const anyComponentContent = componentContent.education
  .extend(componentContent.work.shape)
  .extend(componentContent.skills.shape)
  .extend(componentContent.projects.shape)
  .extend(componentContent.awards.shape)

const componentId = z
  .string()
  .refine((id) => mongoose.Types.ObjectId.isValid(id), 'Not a component ID')
  .describe('Component ID from list_components')

function invalidContent(error: z.ZodError) {
  const issue = error.issues[0]
  if (!issue) return fail('Invalid content.')
  const path = issue.path.map(String).join('.')
  return fail(path ? `${path}: ${issue.message}` : issue.message)
}

/** Library components, and copying one onto a resume. */
export function registerComponentTools(server: McpServer, userId: string) {
  server.registerTool(
    'create_component',
    {
      title: 'Create component',
      description:
        'Save one entry in the component library: a school, job, skill, project or award. type is education, work, skills, projects or awards. content is one item of that section and uses the same fields as the resume. Required fields: institution for education, company for work, name for skills and projects, title for awards. This does not change any resume. If the same content is already saved, the error includes that component id.',
      inputSchema: createComponentInput,
      annotations: writeAnnotations(false, true),
      scopeChallenge: writeScope
    },
    async (input) => {
      const result = await createComponent(userId, input)
      if (result.status === 'invalid_type')
        return fail(
          'Unknown component type. Use education, work, skills, projects or awards.'
        )
      if (result.status === 'invalid_content') return fail(result.error)
      if (result.status === 'duplicate')
        return fail(
          `That content is already saved as component ${String(result.duplicateId)}.`
        )
      return ok({
        status: 'created',
        id: String(result.component._id),
        type: result.component.type,
        content: result.component.content
      })
    }
  )

  server.registerTool(
    'update_component',
    {
      title: 'Update component',
      description:
        'Replace the content of one library component. content must be one item of its current type, with the same fields as that resume section. The type cannot change (type_locked). This does not change resumes that already contain a copy.',
      inputSchema: z.object({
        id: componentId,
        content: anyComponentContent.describe(
          'Fields for its current type, the same ones that section uses on a resume.'
        )
      }),
      annotations: writeAnnotations(true, true),
      scopeChallenge: writeScope
    },
    async ({ id, content }) => {
      // The type is fixed on the component, so load it and keep only that
      // section's fields before saving.
      const existing = await getComponent(userId, id)
      if (!existing) return fail(`No component with ID ${id}.`)
      // Mongoose's lean() result is untyped, so narrow the stored type here.
      const type: unknown = existing.type
      if (!isComponentType(type)) return fail('Unknown component type.')
      const parsed = componentContent[type].safeParse(content)
      if (!parsed.success) return invalidContent(parsed.error)
      const result = await updateComponent(userId, id, {
        type,
        content: parsed.data
      })
      if (result.status === 'not_found')
        return fail(`No component with ID ${id}.`)
      if (result.status === 'type_locked')
        return fail(
          'The component type cannot change (type_locked). Create a new component of the other type instead.'
        )
      if (result.status === 'invalid_content') return fail(result.error)
      if (result.status === 'duplicate')
        return fail(
          `That content is already saved as component ${String(result.duplicateId)}.`
        )
      return ok({
        status: 'updated',
        id: String(result.component._id),
        type: result.component.type,
        content: result.component.content
      })
    }
  )

  server.registerTool(
    'delete_component',
    {
      title: 'Delete component',
      description:
        'Remove one component from the library. Deleting it does not change resumes that already contain a copy.',
      inputSchema: z.object({ id: componentId }),
      annotations: writeAnnotations(true, true),
      scopeChallenge: writeScope
    },
    async ({ id }) => {
      if (!(await deleteComponent(userId, id)))
        return fail(`No component with ID ${id}.`)
      return ok({ status: 'deleted', id })
    }
  )

  server.registerTool(
    'add_component_to_resume',
    {
      title: 'Add component to resume',
      description:
        'Copy a library component into the resume section of the same type. The copy is appended to content.education, content.work, content.skills, content.projects or content.awards. Pass position, a 0-based index, to insert instead of appending; an index past the end appends. The library entry, the other sections, the title and the tags stay as they are. Returns the resume url so the user can preview and export the PDF in Paper Crane.',
      inputSchema: z.object({
        resumeId,
        componentId,
        position: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe(
            '0-based index in the section. Omit to append. An index past the end appends.'
          )
      }),
      annotations: writeAnnotations(false, false),
      scopeChallenge: writeScope
    },
    async ({ resumeId: id, componentId: entryId, position }) => {
      const result = await addComponentToResume(userId, id, entryId, position)
      if (result.status === 'component_not_found')
        return fail(`No component with ID ${entryId}.`)
      if (result.status === 'resume_not_found')
        return fail(`No resume with ID ${id}.`)
      if (result.status === 'invalid_type')
        return fail('That component type cannot be added to a resume.')
      return ok({
        status: 'added',
        resumeId: id,
        type: result.type,
        version: result.version,
        url: editorUrl(id)
      })
    }
  )
}
