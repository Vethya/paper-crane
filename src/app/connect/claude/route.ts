import { env } from '@/env'
import { claudeInstallUrl } from '@/lib/mcpAuth'

// A link of our own for "Add to Claude", so buttons and shared links keep
// working if Claude changes its install link format.
export const GET = () =>
  Response.redirect(
    claudeInstallUrl(
      env.BETTER_AUTH_URL,
      // Tells a preview apart when both are connected in Claude.
      process.env.VERCEL_ENV === 'preview' ? 'Paper Crane Dev' : 'Paper Crane'
    ),
    302
  )
