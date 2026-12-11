import mongoose from 'mongoose'
import { requireScopes, type McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { UpdateTagSchema } from '@/lib/apiSchemas'
import { deleteTag, listTags, updateTag } from '@/lib/services/tags'
import { fail, ok } from './results'

const canWrite = requireScopes('resumes:write')

const tagId = z
  .string()
  .refine((id) => mongoose.Types.ObjectId.isValid(id), 'Not a tag ID')
  .describe('Tag ID from list_tags')

/** Renaming, recoloring and deleting the signed-in user's tags. */
export function registerTagTools(server: McpServer, userId: string) {
  server.registerTool(
    'update_tag',
    {
      title: 'Update tag',
      description:
        'Rename a tag or change its color. Send only the fields to change. A rename also renames the tag on every resume that has it. The new name must not belong to another tag. color is one of gray, red, orange, yellow, green, blue, purple, pink.',
      inputSchema: UpdateTagSchema.extend({ id: tagId }).refine(
        (patch) => patch.name !== undefined || patch.color !== undefined,
        'Provide name or color.'
      ),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
      },
      scopeChallenge: canWrite
    },
    async ({ id, name, color }) => {
      // Resumes store tag names, so two tags with one name would merge.
      if (name !== undefined) {
        const taken = (await listTags(userId)).some(
          (tag) => tag.name === name && String(tag._id) !== id
        )
        if (taken) return fail(`Another tag is already named ${name}.`)
      }
      const tag = await updateTag(userId, id, { name, color })
      if (!tag) return fail(`No tag with ID ${id}.`)
      return ok({ id: String(tag._id), name: tag.name, color: tag.color })
    }
  )

  server.registerTool(
    'delete_tag',
    {
      title: 'Delete tag',
      description:
        'Permanently delete a tag and remove it from every resume that has it. The resumes themselves are kept. Call this only when the user explicitly asks to delete that tag.',
      inputSchema: z.object({ id: tagId }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false
      },
      scopeChallenge: canWrite
    },
    async ({ id }) => {
      if (!(await deleteTag(userId, id))) return fail(`No tag with ID ${id}.`)
      return ok({ id, deleted: true })
    }
  )
}
