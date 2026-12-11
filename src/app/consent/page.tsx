'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { authClient } from '@/db/auth-client'
import { Logo } from '@/components/core/Logo'
import { Button, PrimaryButton } from '@/components/core/Button'
import { describeScopes, urlHost } from '@/lib/mcpAuth'

// Better Auth sends the user here with a signed query (client_id, scope, sig)
// after sign-in. The client plugin adds that query to the consent request.
export default function ConsentPage() {
  const [query, setQuery] = useState<URLSearchParams | null>(null)
  const [clientName, setClientName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setQuery(params)
    const clientId = params.get('client_id')
    if (!clientId) return
    authClient.oauth2
      .publicClient({ query: { client_id: clientId } })
      .then(({ data }) => setClientName(data?.client_name ?? null))
      .catch(() => setClientName(null))
  }, [])

  async function respond(accept: boolean) {
    setSubmitting(true)
    setError(null)
    const { data, error } = await authClient.oauth2.consent({ accept })
    if (error || !data?.url) {
      setError(error?.message ?? 'Something went wrong. Try connecting again.')
      setSubmitting(false)
      return
    }
    window.location.href = data.url
  }

  if (!query) return null
  const name = clientName ?? 'An app'
  const scopes = describeScopes(query.get('scope'))
  // The name is chosen by the client, so show the domains it cannot fake.
  const clientHost = urlHost(query.get('client_id'))
  const redirectHost = urlHost(query.get('redirect_uri'))

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-app-background px-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <Logo />
          </Link>
        </div>

        <div className="rounded-app-panel border border-app-border bg-app-surface p-8">
          <h1 className="text-lg font-semibold text-white">
            {name} wants to access your Paper Crane account
          </h1>
          <dl className="mt-4 space-y-1 text-sm">
            {clientHost && (
              <div className="flex gap-2">
                <dt className="text-app-textMuted">App from</dt>
                <dd className="font-medium text-white">{clientHost}</dd>
              </div>
            )}
            {redirectHost && (
              <div className="flex gap-2">
                <dt className="text-app-textMuted">Sends you back to</dt>
                <dd className="font-medium text-white">{redirectHost}</dd>
              </div>
            )}
          </dl>
          <p className="mt-2 text-xs text-app-textMuted">
            The app chooses its own name. Only allow it if you trust these
            domains.
          </p>
          <p className="mt-4 text-sm text-app-textMuted">It will be able to:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white">
            {scopes.map((scope) => (
              <li key={scope}>{scope}</li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="mt-4 text-sm text-red-400">
              {error}
            </p>
          )}
          <div className="mt-6 flex gap-3">
            <Button
              type="button"
              className="flex-1"
              disabled={submitting}
              onClick={() => respond(false)}
            >
              Deny
            </Button>
            <PrimaryButton
              type="button"
              className="flex-1"
              disabled={submitting}
              onClick={() => respond(true)}
            >
              Allow
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  )
}
