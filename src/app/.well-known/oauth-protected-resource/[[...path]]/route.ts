import { env } from '@/env'
import { protectedResourceMetadata } from '@/lib/mcpAuth'

// RFC 9728 metadata for the /api/mcp resource, served without loading Better
// Auth so a cold start does not slow down Claude's connector check.
export const GET = () => protectedResourceMetadata(env.BETTER_AUTH_URL)
