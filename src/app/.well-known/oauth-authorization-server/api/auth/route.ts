import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider'
import { auth } from '@/lib/auth'

// RFC 8414 discovery for the issuer at /api/auth. Next.js only sends
// /api/auth/* to Better Auth, so root well-known paths need their own route.
export const GET = oauthProviderAuthServerMetadata(auth)
