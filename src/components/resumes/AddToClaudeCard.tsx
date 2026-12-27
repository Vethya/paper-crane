import { useState } from 'react'
import { CloseIcon } from '@/components/ui/icons'
import { useQuery } from '@tanstack/react-query'
import { ClaudeLogo } from '@/components/connect/ClaudeLogo'
import { useQueryAccount } from '@/components/providers/QueryProvider'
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

/**
 * Invites users who have not connected Claude yet, until they close it. It sits
 * bottom left because toasts use the bottom right. The page reads
 * data-corner-card to leave room for it below the resumes.
 */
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
      data-corner-card
      className="fixed inset-x-4 bottom-4 z-30 overflow-hidden rounded-app-card border border-app-controlBorder bg-app-surfaceElevated shadow-lg shadow-black/25 motion-safe:animate-enter-up sm:right-auto sm:w-80"
    >
      <Artwork />
      <div className="p-4">
        <h2 id="add-to-claude" className="text-sm font-medium text-white">
          Edit your resumes in Claude
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Ask Claude to write, update or tailor them. Changes save here.
        </p>
        <a
          href="/connect/claude"
          target="_blank"
          rel="noreferrer"
          onClick={hide}
          className="mt-3 flex h-9 items-center justify-center rounded-app-button bg-white px-4 text-sm font-medium text-app-background transition hover:bg-app-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-app-surfaceElevated"
        >
          Add to Claude
        </a>
        <p className="mt-2.5 text-center text-xs text-slate-400">
          Also in your profile menu, under Connected apps
        </p>
      </div>
      {/* A solid background, because the artwork does not follow the theme. */}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={hide}
        className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-app-button bg-app-surfaceElevated text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CloseIcon size={16} aria-hidden="true" />
      </button>
    </section>
  )
}

/** A request to Claude beside the resume it changed. Phones crop the edges. */
function Artwork() {
  return (
    <svg
      viewBox="0 0 320 150"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="block h-28 w-full sm:h-auto"
    >
      <rect width="320" height="150" fill="#dcd6f7" />
      <g transform="translate(20 10) rotate(4 200 80) scale(0.9)">
        <rect x="166" y="26" width="112" height="150" rx="5" fill="#fff" />
        <path
          d="M195 43.5h54"
          stroke="#3a3650"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M180 70.5h26"
          stroke="#6d6689"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M204 54h36M180 81h84M180 124h84M180 134h66"
          stroke="#cfcbdc"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="174" y="88" width="96" height="26" rx="4" fill="#cfeeda" />
        <path
          d="M180 96h80M180 106h58"
          stroke="#3d9b67"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M27 38h124a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H27a12 12 0 0 1-12-12V50a12 12 0 0 1 12-12Z"
        fill="#2a2640"
      />
      <text fontSize="12" fill="#fff">
        <tspan x="29" y="57">
          Tailor my resume for
        </tspan>
        <tspan x="29" y="73">
          this frontend role
        </tspan>
      </text>
      <rect x="15" y="89" width="27" height="27" rx="8" fill="#fff" />
      <ClaudeLogo x="20" y="94" width="17" height="17" />
    </svg>
  )
}
