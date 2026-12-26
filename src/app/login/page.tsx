'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { GoogleLogo } from '@/components/connect/GoogleLogo'
import { authClient } from '@/db/auth-client'
import { Logo } from '@/components/core/Logo'
import { Button } from '@/components/ui/button'
import { findAiApp } from '@/components/connect/apps'
import { ConnectCard, ExpiredLink } from '@/components/connect/ConnectCard'
import { urlHost } from '@/lib/mcpAuth'

export default function LoginPage() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    // During an MCP sign-in (signed OAuth query in the URL), stay here so the
    // user signs in again and Better Auth resumes the authorization.
    const inOAuthFlow = new URLSearchParams(window.location.search).has('sig')
    if (!isPending && session && !inOAuthFlow) {
      router.replace('/resumes')
    }
  }, [session, isPending, router])

  if (isPending) return null

  async function handleGoogle() {
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: '/resumes'
    })
    if (error && 'error' in error && error.error === 'invalid_signature')
      setExpired(true)
  }

  if (expired) return <ExpiredLink />

  const googleButton = (
    <Button
      type="button"
      variant="secondary"
      className="w-full"
      onClick={handleGoogle}
    >
      <GoogleLogo width={18} height={18} />
      Continue with Google
    </Button>
  )

  // An app sent the user here to connect it, so say what the sign-in is for.
  const query = new URLSearchParams(window.location.search)
  if (query.has('sig')) {
    const clientId = query.get('client_id')
    const name = findAiApp(clientId)?.name ?? urlHost(clientId) ?? 'an app'
    return (
      <ConnectCard
        clientId={clientId}
        name={name}
        title={`Sign in to connect ${name}`}
        description="Next, you choose whether to allow access"
      >
        <div className="mt-6">{googleButton}</div>
      </ConnectCard>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-app-background px-4">
      <div className="w-full max-w-xs">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <Logo />
          </Link>
        </div>

        <div className="rounded-app-panel border border-app-border bg-app-surface p-8">
          {googleButton}
        </div>
      </div>
    </div>
  )
}
