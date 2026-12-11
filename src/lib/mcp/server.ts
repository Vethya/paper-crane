import { McpServer, type McpRequestContext } from '@modelcontextprotocol/server'
import { registerReadTools } from './readTools'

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
        'Paper Crane stores LaTeX resumes. Use list_resumes to find a resume, then get_resume for its content. The user previews and exports PDFs in Paper Crane through the url each resume returns.'
    }
  )
  registerReadTools(server, userId)
  return server
}
