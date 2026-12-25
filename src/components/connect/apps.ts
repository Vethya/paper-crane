import { CLAUDE_CLIENT_ID } from '@/lib/mcpAuth'
import { ClaudeLogo } from './ClaudeLogo'

/**
 * The AI apps we know. An app chooses its own name, so match its exact client
 * ID, or any app could call itself Claude and get the logo.
 */
export const AI_APPS = [
  {
    name: 'Claude',
    clientId: CLAUDE_CLIENT_ID,
    Logo: ClaudeLogo,
    pitch: 'Write, update and tailor your resumes',
    connectHref: '/connect/claude'
  },
  {
    name: 'Claude Code',
    clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
    Logo: ClaudeLogo
  }
]

export function findAiApp(clientId: string | null) {
  return AI_APPS.find((app) => app.clientId === clientId)
}
