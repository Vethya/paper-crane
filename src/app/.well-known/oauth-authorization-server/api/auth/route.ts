import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider'
import { auth } from '@/lib/auth'
import { METADATA_CACHE_CONTROL } from '@/lib/mcpAuth'

// RFC 8414 discovery for the issuer at /api/auth. Next.js only sends
// /api/auth/* to Better Auth, so root well-known paths need their own route.
// Cached at the edge, so a cold start does not slow down Claude's check.
export const GET = oauthProviderAuthServerMetadata(auth, {
  headers: { 'Cache-Control': METADATA_CACHE_CONTROL }
})
