// Shared by the auth server, the MCP route and the consent page.

export const MCP_SCOPES = ['resumes:read', 'resumes:write'] as const

/**
 * Discovery documents only change on a redeploy, and each deploy has its own
 * CDN cache. s-maxage lets Vercel's edge answer them without starting a cold
 * function, and stale-while-revalidate serves an expired copy while it fetches
 * a fresh one, so Claude's connector check never waits for a cold start.
 */
export const METADATA_CACHE_CONTROL =
  'public, s-maxage=3600, stale-while-revalidate=86400'

/** The MCP endpoint URL that every access token is bound to. */
export function mcpResourceUrl(baseUrl: string) {
  return new URL('/api/mcp', baseUrl).toString()
}

/**
 * Opens Claude's "Add custom connector" window with the name and address
 * filled in. Without a name, Claude makes one up from the domain.
 */
export function claudeInstallUrl(baseUrl: string, name: string) {
  const url = new URL('https://claude.ai/customize/connectors')
  url.searchParams.set('modal', 'add-custom-connector')
  url.searchParams.set('connectorName', name)
  url.searchParams.set('connectorUrl', mcpResourceUrl(baseUrl))
  // Claude documents percent-encoding, so send spaces as %20, not "+".
  return url.href.replaceAll('+', '%20')
}

// Claude's web, desktop and mobile apps identify themselves with this URL.
// Claude Code has another one on the same host, so match all of it.
export const CLAUDE_CLIENT_ID =
  'https://claude.ai/oauth/mcp-oauth-client-metadata'

/**
 * Whether the user has allowed Claude before. A consent outlives a disconnect
 * in Claude, so this does not mean that Claude is connected right now.
 */
export function hasClaudeConsent(consents: { clientId: string }[]) {
  return consents.some(({ clientId }) => clientId === CLAUDE_CLIENT_ID)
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
    { headers: { 'Cache-Control': METADATA_CACHE_CONTROL } }
  )
}

/** What each scope lets the client do, as shown on the consent page. */
export const SCOPE_DESCRIPTIONS: Record<
  string,
  { title: string; detail?: string }
> = {
  openid: { title: 'Confirm who you are' },
  profile: { title: 'See your name and profile picture' },
  email: { title: 'See your email address' },
  offline_access: {
    title: 'Stay connected',
    detail: 'Until you remove it in Connected apps'
  },
  'resumes:read': {
    title: 'Read your resumes',
    detail: 'Including components and tags'
  },
  'resumes:write': {
    title: 'Create, edit and delete your resumes',
    detail: 'Also components and tags. Saves right away.'
  }
}

export function describeScopes(scope: string | null) {
  return (scope ?? '')
    .split(' ')
    .filter(Boolean)
    .map((name) => SCOPE_DESCRIPTIONS[name] ?? { title: name })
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

/**
 * Whether a sign-in link can still be used. Better Auth adds a signature and
 * an expiry time in seconds. It checks both again when the user allows access,
 * so this only decides which screen to show.
 */
export function isLiveOAuthLink(
  { clientId, sig, exp }: Record<'clientId' | 'sig' | 'exp', string | null>,
  now = Date.now()
) {
  return !!clientId && !!sig && Number(exp) * 1000 > now
}
