// Shared by the auth server, the MCP route and the consent page.

export const MCP_SCOPES = ['resumes:read', 'resumes:write'] as const

/** The MCP endpoint URL that every access token is bound to. */
export function mcpResourceUrl(baseUrl: string) {
  return new URL('/api/mcp', baseUrl).toString()
}

/**
 * The 401 for a request with no credentials, matching what requireMcpAuth
 * sends: it points the client at the protected resource metadata (RFC 9728)
 * and names the scopes to request.
 */
export function mcpChallenge(baseUrl: string) {
  const metadata = new URL(
    '/.well-known/oauth-protected-resource/api/mcp',
    baseUrl
  ).href
  return Response.json(
    {
      jsonrpc: '2.0',
      error: { code: -32000, message: 'missing authorization header' },
      id: null
    },
    {
      status: 401,
      headers: {
        'WWW-Authenticate': `Bearer resource_metadata="${metadata}", scope="${MCP_SCOPES.join(' ')}"`,
        'Access-Control-Expose-Headers': 'WWW-Authenticate'
      }
    }
  )
}

/**
 * RFC 9728 protected resource metadata for /api/mcp. It only depends on the
 * base URL, so it is built here without loading Better Auth, which would add
 * a cold start to the second request Claude makes while checking the server.
 * DPoP is not advertised, so clients send plain bearer tokens.
 */
export function protectedResourceMetadata(baseUrl: string) {
  return Response.json(
    {
      resource: mcpResourceUrl(baseUrl),
      authorization_servers: [new URL('/api/auth', baseUrl).href],
      bearer_methods_supported: ['header'],
      scopes_supported: [...MCP_SCOPES]
    },
    { headers: { 'Cache-Control': 'public, max-age=15' } }
  )
}

/** What each scope lets the client do, as shown on the consent page. */
export const SCOPE_DESCRIPTIONS: Record<string, string> = {
  openid: 'Confirm who you are',
  profile: 'See your name and profile picture',
  email: 'See your email address',
  offline_access: 'Stay connected until you disconnect it',
  'resumes:read': 'Read your resumes, components and tags',
  'resumes:write': 'Create, edit and delete your resumes, components and tags'
}

export function describeScopes(scope: string | null) {
  return (scope ?? '')
    .split(' ')
    .filter(Boolean)
    .map((name) => SCOPE_DESCRIPTIONS[name] ?? name)
}
