import { ApproveScreen } from '@/components/connect/ApproveScreen'
import { ExpiredLink } from '@/components/connect/ConnectCard'
import { isLiveOAuthLink } from '@/lib/mcpAuth'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

// Better Auth sends the user here with a signed query after sign-in. This runs
// on the server so that a wrong clock on the user's device cannot expire it.
export default async function ConsentPage({
  searchParams
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams
  const get = (key: string) => {
    const value = params[key]
    return typeof value === 'string' ? value : null
  }
  const clientId = get('client_id')
  const live = isLiveOAuthLink({ clientId, sig: get('sig'), exp: get('exp') })
  if (!clientId || !live) return <ExpiredLink />

  return (
    <ApproveScreen
      clientId={clientId}
      redirectUri={get('redirect_uri')}
      scope={get('scope')}
    />
  )
}
