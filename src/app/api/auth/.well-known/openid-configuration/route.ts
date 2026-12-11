import { oauthProviderOpenIdConfigMetadata } from '@better-auth/oauth-provider'
import { auth } from '@/lib/auth'

// OpenID discovery at {issuer}/.well-known/openid-configuration.
export const GET = oauthProviderOpenIdConfigMetadata(auth)
