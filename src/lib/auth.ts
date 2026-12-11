import { betterAuth } from 'better-auth'
import { mongodbAdapter } from 'better-auth/adapters/mongodb'
import { jwt } from 'better-auth/plugins'
import { cimd } from '@better-auth/cimd'
import { fetchClientMetadataResource } from '@better-auth/cimd/node'
import { mcp } from '@better-auth/mcp'
import { client, db } from '@/db/index'
import { env } from '@/env'
import { MCP_SCOPES, mcpResourceUrl } from '@/lib/mcpAuth'

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  // The JWT plugin's own /token endpoint would mint session JWTs that MCP
  // clients don't need, so only the OAuth token endpoint stays on.
  disabledPaths: ['/token'],
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET
    }
  },
  plugins: [
    // Signs MCP access tokens and serves the keys at /api/auth/jwks.
    jwt({ disableSettingJwtHeader: true }),
    // Makes this app the OAuth server for MCP clients such as Claude. Tokens
    // are bound to the /api/mcp resource, so they work nowhere else.
    mcp({
      loginPage: '/login',
      consentPage: '/consent',
      resource: mcpResourceUrl(env.BETTER_AUTH_URL),
      // Only user sign-ins; no machine-to-machine client_credentials tokens.
      grantTypes: ['authorization_code', 'refresh_token'],
      scopes: ['openid', 'profile', 'email', 'offline_access', ...MCP_SCOPES]
    }),
    // Clients identify themselves with a metadata URL instead of registering.
    cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' })
  ]
})
