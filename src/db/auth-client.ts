import { createAuthClient } from 'better-auth/react'
import { oauthProviderClient } from '@better-auth/oauth-provider/client'

// oauthProviderClient carries the signed OAuth query from /login and /consent
// into sign-in and consent requests, so an MCP sign-in resumes after Google.
export const authClient = createAuthClient({
  plugins: [oauthProviderClient()]
})
