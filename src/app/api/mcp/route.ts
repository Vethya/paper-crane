import { createMcpHandler } from '@modelcontextprotocol/server'
import { requireMcpAuth } from '@better-auth/mcp'
import { auth } from '@/lib/auth'
import { env } from '@/env'
import { MCP_SCOPES, mcpResourceUrl } from '@/lib/mcpAuth'
import { createPaperCraneServer } from '@/lib/mcp/server'

// One fresh MCP server per request, no sessions. 2025-era clients are served
// statelessly too, so clients on either protocol version can connect.
const mcp = createMcpHandler(createPaperCraneServer, {
  onerror: (error) => console.error('[mcp]', error)
})

// requireMcpAuth checks the bearer token's signature, issuer, expiry and
// audience (this endpoint), and answers 401 with discovery hints otherwise.
const handler = requireMcpAuth(
  auth,
  (request, claims) =>
    mcp.fetch(request, {
      authInfo: {
        token: request.headers.get('authorization')?.slice(7) ?? '',
        clientId: String(claims.azp ?? ''),
        scopes: String(claims.scope ?? '')
          .split(' ')
          .filter(Boolean),
        extra: { userId: claims.sub }
      }
    }),
  {
    resource: mcpResourceUrl(env.BETTER_AUTH_URL),
    requiredScopes: ['resumes:read'],
    // Clients request the scopes named in the 401 challenge, so name both:
    // otherwise Claude signs in read-only and every write tool returns 403.
    challengeScopes: MCP_SCOPES
  }
)

export { handler as GET, handler as POST, handler as DELETE }
