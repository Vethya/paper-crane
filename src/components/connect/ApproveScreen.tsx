'use client'

import { useEffect, useState } from 'react'
import { CheckIcon } from '@/components/ui/icons'
import { authClient } from '@/db/auth-client'
import { Button, PrimaryButton } from '@/components/core/Button'
import { UserAvatar } from '@/components/core/UserAvatar'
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
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (app) return
    authClient.oauth2
      .publicClient({ query: { client_id: clientId } })
      .then(({ data }) => setChosenName(data?.client_name ?? null))
      .catch(() => {})
  }, [app, clientId])

  async function respond(accept: boolean) {
    setSubmitting(true)
    setError(null)
    // The client plugin adds the signed query from the URL to this request.
    const { data, error } = await authClient.oauth2.consent({ accept })
    if (data?.url) {
      window.location.href = data.url
      return
    }
    setSubmitting(false)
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
        <div className="mt-6 flex items-center gap-3 rounded-app-card border border-app-border px-3 py-2.5">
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
        <p className="mt-5 rounded-app-card border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-white">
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
          className="h-10"
          disabled={submitting}
          onClick={() => respond(false)}
        >
          Deny
        </Button>
        <PrimaryButton
          type="button"
          disabled={submitting}
          onClick={() => respond(true)}
        >
          Allow
        </PrimaryButton>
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
