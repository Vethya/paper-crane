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

/**
 * The host of a URL, or null when the value is not a URL. A client ID that is
 * a metadata URL (CIMD) is controlled by whoever hosts it, so its host is the
 * part of the client's identity the user can trust, unlike its chosen name.
 */
export function urlHost(value: string | null) {
  if (!value) return null
  try {
    return new URL(value).host || null
  } catch {
    return null
  }
}
