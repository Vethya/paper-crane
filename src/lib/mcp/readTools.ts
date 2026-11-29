import mongoose from 'mongoose'
import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/server'
import { getResume, listResumes } from '@/lib/services/resumes'
import { listTags } from '@/lib/services/tags'
import { listComponents } from '@/lib/services/components'
import { componentTypes } from '@/lib/resumeComponents'
import { editorUrl, fail, ok } from './results'

const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const

export const resumeId = z
  .string()
  .refine((id) => mongoose.Types.ObjectId.isValid(id), 'Not a resume ID')
  .describe('Resume ID from list_resumes')

/** Tools that only read the signed-in user's data. */
export function registerReadTools(server: McpServer, userId: string) {
  server.registerTool(
    'list_resumes',
    {
      title: 'List resumes',
      description:
        "List the user's resumes, newest first. Filter by text in the title or by tag name. Returns IDs, titles, tags and links to open each resume in Paper Crane.",
      inputSchema: z.object({
        query: z.string().optional().describe('Text to find in the title'),
        tag: z.string().optional().describe('Exact tag name')
      }),
      annotations: READ_ONLY
    },
    async ({ query, tag }) => {
      const needle = query?.trim().toLowerCase()
      const resumes = (await listResumes(userId))
        .filter((r) => !needle || r.title.toLowerCase().includes(needle))
        .filter((r) => !tag || r.tags?.includes(tag))
        .map((r) => ({
          id: String(r._id),
          title: r.title,
          tags: r.tags ?? [],
          updatedAt: r.updatedAt,
          url: editorUrl(r._id)
        }))
      return ok({ resumes })
    }
  )

  server.registerTool(
    'get_resume',
    {
      title: 'Get resume',
      description:
        'Get one resume with its full content: basics, work, education, skills, projects, awards, section headings, section order and template. To preview or export a PDF, the user opens the returned url.',
      inputSchema: z.object({ id: resumeId }),
      annotations: READ_ONLY
    },
    async ({ id }) => {
      const resume = await getResume(userId, id)
      if (!resume) return fail(`No resume with ID ${id}.`)
      return ok({
        id: String(resume._id),
        title: resume.title,
        tags: resume.tags ?? [],
        content: resume.content,
        updatedAt: resume.updatedAt,
        url: editorUrl(resume._id)
      })
    }
  )

  server.registerTool(
    'list_tags',
    {
      title: 'List tags',
      description: 'List the tags the user can put on resumes.',
      inputSchema: z.object({}),
      annotations: READ_ONLY
    },
    async () => {
      const tags = (await listTags(userId)).map((t) => ({
        id: String(t._id),
        name: t.name,
        color: t.color
      }))
      return ok({ tags })
    }
  )

  server.registerTool(
    'list_components',
    {
      title: 'List components',
      description:
        "List the user's component library: reusable work, education, skills, projects and awards entries that can be copied into resumes.",
      inputSchema: z.object({
        type: z.enum(componentTypes).optional().describe('Only this type')
      }),
      annotations: READ_ONLY
    },
    async ({ type }) => {
      const result = await listComponents(userId, type ?? null)
      if (result.status !== 'ok') return fail(`Unknown component type.`)
      const components = result.components.map((c) => ({
        id: String(c._id),
        type: c.type,
        content: c.content
      }))
      return ok({ components })
    }
  )
}
