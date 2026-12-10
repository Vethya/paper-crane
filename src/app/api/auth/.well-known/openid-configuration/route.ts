import { oauthProviderOpenIdConfigMetadata } from '@better-auth/oauth-provider'
import { auth } from '@/lib/auth'
import { METADATA_CACHE_CONTROL } from '@/lib/mcpAuth'

// OpenID discovery at {issuer}/.well-known/openid-configuration.
export const GET = oauthProviderOpenIdConfigMetadata(auth, {
  headers: { 'Cache-Control': METADATA_CACHE_CONTROL }
})
