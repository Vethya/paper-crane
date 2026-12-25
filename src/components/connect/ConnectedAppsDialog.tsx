import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { authClient } from '@/db/auth-client'
import { Button } from '@/components/core/Button'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { LoadingLabel } from '@/components/ui/loading-label'
import { Skeleton } from '@/components/ui/skeleton'
import { urlHost } from '@/lib/mcpAuth'
import { consentsQuery, type Consent } from '@/lib/queries'
import { AI_APPS, findAiApp } from './apps'
import { AppTile } from './ConnectCard'

type RemovableApp = { clientId: string; name: string }

const dialogClass =
  'border border-app-border bg-app-surface text-slate-100 max-w-md'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The apps that can use this account, with a way to add or remove each. */
export function ConnectedAppsDialog({ open, onOpenChange }: Props) {
  const queryClient = useQueryClient()
  const { queryKey } = consentsQuery(useQueryAccount())
  // The name stays set after the question closes, for the closing animation.
  const [app, setApp] = useState({ clientId: '', name: '', asking: false })
  const [busy, setBusy] = useState(false)

  const stopAsking = () => setApp({ ...app, asking: false })

  async function remove() {
    setBusy(true)
    try {
      const response = await fetch('/api/connected-apps', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: app.clientId })
      })
      if (!response.ok) throw new Error()
      // A check that started before the removal must not bring the app back.
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData<Consent[]>(queryKey, (consents) =>
        consents?.filter(({ clientId }) => clientId !== app.clientId)
      )
      stopAsking()
    } catch {
      toast.error(`Could not remove ${app.name}. Try again.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={dialogClass}>
        <DialogHeader>
          <DialogTitle className="text-white">Connected apps</DialogTitle>
          <DialogDescription className="text-slate-400">
            Apps that can use your Paper Crane account.
          </DialogDescription>
        </DialogHeader>
        <AppList onRemove={(app) => setApp({ ...app, asking: true })} />
        <Dialog open={app.asking} onOpenChange={() => !busy && stopAsking()}>
          <DialogContent showCloseButton={false} className={dialogClass}>
            <DialogHeader>
              <DialogTitle className="text-white">
                Remove {app.name}?
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                It will lose access to your resumes. You can add it back later.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 pt-2">
              <Button disabled={busy} onClick={stopAsking}>
                Cancel
              </Button>
              <button
                disabled={busy}
                aria-busy={busy}
                onClick={remove}
                className="h-9 rounded-app-button bg-red-600 px-4 text-sm font-medium text-[rgb(255_255_255)] transition hover:bg-red-500 disabled:opacity-50"
              >
                <LoadingLabel loading={busy}>Remove</LoadingLabel>
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}

function AppList({ onRemove }: { onRemove: (app: RemovableApp) => void }) {
  const {
    data: consents,
    isError,
    refetch
  } = useQuery({
    ...consentsQuery(useQueryAccount()),
    // The user connects an app in another tab, so check again on return.
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always'
  })

  if (!consents && !isError) return <Skeleton className="h-12 w-full" />
  if (!consents)
    return (
      <div role="alert" className="flex items-center gap-3 text-sm">
        <p className="mr-auto">Could not load your connected apps.</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    )

  const connectable = AI_APPS.filter((app) => app.connectHref)
  const clientIds = [...connectable, ...consents].map((item) => item.clientId)
  return (
    <ul className="space-y-4">
      {[...new Set(clientIds)].map((clientId) => (
        <AppRow
          key={clientId}
          clientId={clientId}
          consent={consents.find((item) => item.clientId === clientId)}
          onRemove={onRemove}
        />
      ))}
    </ul>
  )
}

interface AppRowProps {
  clientId: string
  consent?: Consent
  onRemove: (app: RemovableApp) => void
}

function AppRow({ clientId, consent, onRemove }: AppRowProps) {
  const app = findAiApp(clientId)
  const { data: client } = useQuery({
    queryKey: ['oauth-client-name', clientId],
    queryFn: () =>
      authClient.oauth2.publicClient({ query: { client_id: clientId } }),
    enabled: !app
  })
  const host = urlHost(clientId)
  const name = app?.name ?? client?.data?.client_name ?? host ?? 'Unknown app'

  let detail = app?.pitch
  if (consent) {
    const canEdit = consent.scopes?.includes('resumes:write')
    detail = `Can read ${canEdit ? 'and edit ' : ''}your resumes`
    // An unknown app chose its own name, so show its address too.
    if (!app && host) detail += `. From ${host}`
  }

  return (
    <li className="flex items-center gap-3">
      <AppTile clientId={clientId} name={name} />
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="text-sm font-medium text-white">{name}</p>
        <p className="text-xs text-slate-400">{detail}</p>
      </div>
      {consent ? (
        <Button
          aria-label={`Remove ${name}`}
          onClick={() => onRemove({ clientId, name })}
        >
          Remove
        </Button>
      ) : (
        <a
          href={app?.connectHref}
          target="_blank"
          rel="noreferrer"
          aria-label={`Connect ${name}`}
          className="flex h-9 items-center rounded-app-button bg-white px-4 text-sm font-medium text-app-background transition hover:bg-app-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Connect
        </a>
      )}
    </li>
  )
}
