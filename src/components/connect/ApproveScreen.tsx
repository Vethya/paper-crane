'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckIcon } from '@/components/ui/icons'
import { authClient } from '@/db/auth-client'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/core/UserAvatar'
import { usePageRestore } from '@/hooks/usePageRestore'
import { describeScopes, urlHost } from '@/lib/mcpAuth'
import { findAiApp } from './apps'
import { ConnectCard, ExpiredLink } from './ConnectCard'

interface Props {
  clientId: string
  redirectUri: string | null
  scope: string | null
}

export function ApproveScreen({ clientId, redirectUri, scope }: Props) {
  const { data: session } = authClient.useSession()
  const app = findAiApp(clientId)
  const [chosenName, setChosenName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  // The answer being sent, so only the clicked button shows the spinner.
  const [answer, setAnswer] = useState<'allow' | 'deny' | null>(null)
  usePageRestore(useCallback(() => setAnswer(null), []))

  useEffect(() => {
    if (app) return
    authClient.oauth2
      .publicClient({ query: { client_id: clientId } })
      .then(({ data }) => setChosenName(data?.client_name ?? null))
      .catch(() => {})
  }, [app, clientId])

  async function respond(accept: boolean) {
    setAnswer(accept ? 'allow' : 'deny')
    setError(null)
    // The client plugin adds the signed query from the URL to this request.
    // It rejects when the server cannot be reached.
    const { data, error } = await authClient.oauth2
      .consent({ accept })
      .catch(() => ({ data: null, error: null }))
    if (data?.url) {
      window.location.href = data.url
      // A desktop app's own link opens the app and leaves this page open.
      if (!/^https?:/i.test(data.url)) setAnswer(null)
      return
    }
    setAnswer(null)
    if (error && 'error' in error && error.error === 'invalid_signature')
      setExpired(true)
    else
      setError(error?.message ?? 'Something went wrong. Try connecting again.')
  }

  if (expired) return <ExpiredLink />

  // The app chooses its own name, but it cannot fake these domains.
  const clientHost = urlHost(clientId)
  const redirectHost = urlHost(redirectUri)
  const name = app?.name ?? chosenName ?? clientHost ?? 'An app'
  const user = session?.user

  return (
    <ConnectCard
      clientId={clientId}
      name={name}
      title={`Connect ${name} to Paper Crane`}
      description="It is asking for access to your account"
    >
      {user && (
        <div className="mt-6 flex items-center gap-3 rounded-app-button bg-app-surfaceElevated px-3 py-2.5">
          <UserAvatar user={user} />
          <div className="min-w-0 text-sm">
            <p className="truncate font-medium text-white">
              {user.name || user.email}
            </p>
            {user.name && (
              <p className="truncate text-xs text-slate-400">{user.email}</p>
            )}
          </div>
        </div>
      )}

      <ul aria-label="It will be able to" className="mt-5 space-y-3">
        {describeScopes(scope).map(({ title, detail }) => (
          <li key={title} className="flex gap-2.5 text-sm text-white">
            <CheckIcon
              size={16}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-emerald-500"
            />
            <div>
              {title}
              {detail && <p className="text-xs text-slate-400">{detail}</p>}
            </div>
          </li>
        ))}
      </ul>

      {!app && (
        <p className="mt-5 rounded-app-button bg-amber-500/15 px-3 py-2.5 text-xs text-white">
          We do not know this app, and it chose its own name. Only allow it if
          you trust the address below.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={answer === 'allow'}
          loading={answer === 'deny'}
          onClick={() => respond(false)}
        >
          Deny
        </Button>
        <Button
          type="button"
          disabled={answer === 'deny'}
          loading={answer === 'allow'}
          onClick={() => respond(true)}
        >
          Allow
        </Button>
      </div>

      <p className="mt-4 text-balance text-center text-xs text-slate-400 [overflow-wrap:anywhere]">
        {clientHost && (
          <>
            App from{' '}
            <span className="font-medium text-white">{clientHost}</span>.{' '}
          </>
        )}
        {redirectHost && (
          <>
            You will return to{' '}
            <span className="font-medium text-white">{redirectHost}</span>.
          </>
        )}
      </p>
    </ConnectCard>
  )
}
