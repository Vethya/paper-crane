'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useSyncExternalStore } from 'react'
import { ConnectedAppsDialog } from '@/components/connect/ConnectedAppsDialog'
import { UserAvatar } from '@/components/core/UserAvatar'
import {
  fadeToTheme,
  getStoredTheme,
  isThemeFading
} from '@/components/theme/ThemeProvider'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  FileIcon,
  LogOutIcon,
  MoonIcon,
  PlugIcon,
  SortIcon,
  SunIcon
} from '@/components/ui/icons'
import { authClient } from '@/db/auth-client'

interface Props {
  // Shows the name next to the picture, for the bottom of a sidebar.
  row?: boolean
  // A way back to the resumes, for pages without the library's own links.
  showResumesLink?: boolean
}

function onThemeChange(notify: () => void) {
  window.addEventListener('themechange', notify)
  return () => window.removeEventListener('themechange', notify)
}

export function AccountMenu({ row, showResumesLink }: Props) {
  const { data: session, isPending } = authClient.useSession()
  const router = useRouter()
  const theme = useSyncExternalStore(
    onThemeChange,
    getStoredTheme,
    () => 'dark'
  )
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [appsOpen, setAppsOpen] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await authClient.signOut({
        fetchOptions: { onSuccess: () => router.push('/login') }
      })
    } finally {
      setLoggingOut(false)
    }
  }

  if (isPending) return null

  const user = session?.user
  if (!user)
    return (
      <Button asChild variant="secondary">
        <Link href="/login">Log in</Link>
      </Button>
    )

  const name = user.name || user.email

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {row ? (
            <button className="flex w-full min-w-0 items-center gap-2.5 rounded-full p-[7px] text-left text-sm font-semibold text-white transition-colors hover:bg-app-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-app-control">
              <UserAvatar user={user} />
              <span className="min-w-0 flex-1 truncate">{name}</span>
              <SortIcon size={14} className="mr-1.5 shrink-0 text-slate-400" />
            </button>
          ) : (
            <button
              aria-label={`Account menu, ${name}`}
              className="shrink-0 rounded-full transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-app-background"
            >
              <UserAvatar user={user} />
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={row ? 'start' : 'end'}
          side={row ? 'top' : 'bottom'}
          className={
            row ? 'w-[var(--radix-dropdown-menu-trigger-width)]' : 'w-52'
          }
          // During the fade every click lands on the page, even one on the
          // menu, and would count as a click outside.
          onPointerDownOutside={(event) => {
            if (isThemeFading()) event.preventDefault()
          }}
        >
          {!row && (
            <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          )}
          {showResumesLink && (
            <DropdownMenuItem asChild>
              <Link href="/resumes">
                <FileIcon />
                My Resumes
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            // Keeps the menu open, so the theme is easy to switch back.
            onSelect={(event) => {
              event.preventDefault()
              fadeToTheme(theme === 'dark' ? 'light' : 'dark')
            }}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setAppsOpen(true)}>
            <PlugIcon />
            Connected apps
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLogoutOpen(true)}>
            <LogOutIcon />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConnectedAppsDialog open={appsOpen} onOpenChange={setAppsOpen} />
      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Log out?"
        description="You will need to sign in again to access your resumes."
        confirmLabel="Log out"
        onConfirm={handleLogout}
        busy={loggingOut}
      />
    </>
  )
}
