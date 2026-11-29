import type { CallToolResult } from '@modelcontextprotocol/server'
import { env } from '@/env'

/** A successful tool result: JSON text for the model plus structured data. */
export function ok(data: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    structuredContent: data
  }
}

/**
 * A tool error the model can read and act on. MCP reports tool failures in
 * the result (isError), not as protocol errors, so the model sees the reason.
 */
export function fail(message: string): CallToolResult {
  return { content: [{ type: 'text', text: message }], isError: true }
}

/** Where the user previews, renders and exports a resume. */
export function editorUrl(resumeId: unknown) {
  return new URL(`/generator?id=${String(resumeId)}`, env.BETTER_AUTH_URL).href
}
