import { McpServer, type McpRequestContext } from '@modelcontextprotocol/server'
import { registerComponentTools } from './componentTools'
import { registerReadTools } from './readTools'
import { registerTagTools } from './tagTools'
import { registerWriteTools } from './writeTools'

/**
 * Builds the MCP server for one request. The route verifies the access token
 * and passes the user's ID in authInfo.extra, so every tool acts only on
 * that user's data.
 */
export function createPaperCraneServer({ authInfo }: McpRequestContext) {
  const userId = authInfo?.extra?.userId
  if (typeof userId !== 'string') throw new Error('MCP request has no user')

  const server = new McpServer(
    { name: 'paper-crane', title: 'Paper Crane', version: '1.0.0' },
    {
      instructions:
        'Paper Crane stores LaTeX resumes. Use list_resumes to find a resume, then get_resume for its content before changing it. Write tools change one part at a time and return a url where the user previews and exports the PDF. Delete a resume only when the user asks.'
    }
  )
  registerReadTools(server, userId)
  registerWriteTools(server, userId)
  registerComponentTools(server, userId)
  registerTagTools(server, userId)
  return server
}
