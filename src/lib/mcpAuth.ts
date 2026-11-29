// Shared by the auth server, the MCP route and the consent page.

export const MCP_SCOPES = ['resumes:read', 'resumes:write'] as const

/** The MCP endpoint URL that every access token is bound to. */
export function mcpResourceUrl(baseUrl: string) {
  return new URL('/api/mcp', baseUrl).toString()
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
