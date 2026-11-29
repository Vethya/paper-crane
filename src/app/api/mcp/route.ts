import { env } from '@/env'
import { mcpChallenge } from '@/lib/mcpAuth'

// Clients probe this endpoint without a token to find out how to sign in, and
// Claude gives up on that check after about 5 seconds. Loading Better Auth and
// connecting to MongoDB on a cold start takes about as long, so a request
// without credentials gets its 401 here, and the auth stack loads only when a
// token arrives. The full handler sends the same challenge for a bad token.
let handler: Promise<(request: Request) => Promise<Response>> | null = null

async function route(request: Request) {
  if (!request.headers.get('authorization'))
    return mcpChallenge(env.BETTER_AUTH_URL)
  handler ??= import('@/lib/mcp/handler').then((m) => m.handleMcpRequest)
  return (await handler)(request)
}

export { route as GET, route as POST, route as DELETE }
