import { useState } from 'react'
import { Plug, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { toast } from '@/components/ui/sonner'
import { hasClaudeConsent } from '@/lib/mcpAuth'
import { consentsQuery } from '@/lib/queries'

const storageKey = (account: string | null) => `claude-card-hidden:${account}`

// Storage can throw when the browser blocks site data.
function wasHidden(account: string | null) {
  try {
    return !!localStorage.getItem(storageKey(account))
  } catch {
    return false
  }
}

interface Props {
  // False while the page has no resumes to show. The check for Claude still
  // starts then, so the card usually appears together with the list.
  show: boolean
  // Runs after the user closes the card, to move focus off the removed button.
  onHide: () => void
}

/** Invites users who have not connected Claude yet, until they close it. */
export function AddToClaudeCard({ show, onHide }: Props) {
  const account = useQueryAccount()
  const [hidden, setHidden] = useState(() => wasHidden(account))
  const { data: connected } = useQuery({
    ...consentsQuery(account),
    select: hasClaudeConsent,
    enabled: !!account && !hidden
  })
  // Undefined while loading or after an error. The account menu has the link.
  if (!show || hidden || connected !== false) return null

  function hide() {
    try {
      localStorage.setItem(storageKey(account), '1')
    } catch {}
    setHidden(true)
    onHide()
  }

  return (
    <section
      aria-labelledby="add-to-claude"
      className="mb-5 flex flex-col gap-3 rounded-app-card border border-app-border bg-app-surface p-4 motion-safe:animate-enter-up sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1">
        <h2 id="add-to-claude" className="text-sm font-medium text-white">
          Use Paper Crane in Claude
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Ask Claude to write, update or tailor your resumes. Changes save here.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <a
          href="/connect/claude"
          target="_blank"
          rel="noreferrer"
          onClick={hide}
          className="flex h-9 items-center gap-2 whitespace-nowrap rounded-app-button border border-app-controlBorder bg-app-control px-4 text-sm font-medium text-white transition hover:bg-app-controlHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plug size={15} aria-hidden="true" />
          Add to Claude
        </a>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => {
            hide()
            toast('You can still add Claude from the account menu.')
          }}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-app-button text-slate-400 transition hover:bg-app-hover hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
