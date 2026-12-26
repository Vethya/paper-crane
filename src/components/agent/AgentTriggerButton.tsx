'use client'

import { useAtom, useAtomValue } from 'jotai'
import { SparkleIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { agentOpenAtom } from '../../atoms/agentAtom'
import { agentPendingEditsAtom } from '../../atoms/agentEdits'
import { authClient } from '../../db/auth-client'

export function AgentTriggerButton() {
  const [open, setOpen] = useAtom(agentOpenAtom)
  const pendingEdits = useAtomValue(agentPendingEditsAtom)
  const { data: session } = authClient.useSession()
  const router = useRouter()

  if (open) return null

  const pendingList = pendingEdits.filter((e) => e.status === 'pending')
  if (pendingList.length > 0) return null

  function handleClick() {
    if (!session) {
      router.push('/login')
      return
    }
    setOpen(true)
  }

  return (
    <Button
      variant="secondary"
      onClick={handleClick}
      className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 bg-popover shadow-app-pop"
    >
      <SparkleIcon />
      Resume Agent
    </Button>
  )
}
