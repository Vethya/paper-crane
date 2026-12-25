import { auth } from '@/lib/auth'

const grant = (userId: string, clientId: string) => [
  { field: 'userId', value: userId },
  { field: 'clientId', value: clientId }
]

/** Whether the user still allows this app. Removing the app ends it. */
export async function isAppAllowed(userId: string, clientId: string) {
  const { adapter } = await auth.$context
  const where = grant(userId, clientId)
  return !!(await adapter.findOne({ model: 'oauthConsent', where }))
}

/**
 * Ends an app's access to the user's account. Better Auth's own
 * /oauth2/delete-consent keeps the refresh tokens, so the app could still get
 * new access. The consent goes first, because every MCP request checks it.
 */
export async function removeApp(userId: string, clientId: string) {
  const { adapter } = await auth.$context
  const where = grant(userId, clientId)
  for (const model of ['oauthConsent', 'oauthRefreshToken', 'oauthAccessToken'])
    await adapter.deleteMany({ model, where })
}
