import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, mocked, screen, waitFor } from 'storybook/test'
import { Toaster } from '@/components/ui/sonner'
import LoginPage from '@/app/login/page'
import { authClient } from '@/db/auth-client'
import { CLAUDE_CLIENT_ID } from '@/lib/mcpAuth'

/** Opens the page as if an app had sent the user to it. */
function openFrom(clientId: string) {
  const before = window.location.href
  const url = new URL(before)
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('sig', 'story')
  window.history.replaceState(window.history.state, '', url)
  return () => window.history.replaceState(window.history.state, '', before)
}

const meta = {
  component: LoginPage,
  parameters: {
    layout: 'fullscreen',
    session: { data: null, isPending: false }
  }
} satisfies Meta<typeof LoginPage>
export default meta
type Story = StoryObj<typeof meta>

export const Normal: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Continue with Google' })
    ).toBeVisible()
    await expect(canvas.queryByRole('heading')).toBeNull()
  }
}

export const FromClaude: Story = {
  beforeEach: () => openFrom(CLAUDE_CLIENT_ID),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Sign in to connect Claude' })
    ).toBeVisible()
    await expect(
      canvas.getByRole('button', { name: 'Continue with Google' })
    ).toBeVisible()
  }
}

export const FromUnknownApp: Story = {
  beforeEach: () => openFrom('https://app.example/client.json'),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Sign in to connect app.example' })
    ).toBeVisible()
  }
}

export const Expired: Story = {
  beforeEach: () => {
    mocked(authClient.signIn.social).mockResolvedValue({
      data: null,
      error: { error: 'invalid_signature' }
    })
    return openFrom(CLAUDE_CLIENT_ID)
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Continue with Google' })
    )
    await expect(
      await canvas.findByRole('heading', { name: 'This link has expired' })
    ).toBeVisible()
  }
}

export const SigningIn: Story = {
  beforeEach: () => {
    mocked(authClient.signIn.social).mockReturnValue(new Promise(() => {}))
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: /Continue with Google/ })
    await userEvent.click(button)
    await expect(button).toBeDisabled()
    await expect(button).toHaveAttribute('aria-busy', 'true')

    // The Back button shows the page as it was left.
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true })
    )
    await waitFor(() => expect(button).toBeEnabled())
  }
}

export const ServerUnreachable: Story = {
  beforeEach: () => {
    mocked(authClient.signIn.social).mockRejectedValue(new TypeError())
  },
  render: () => (
    <>
      <LoginPage />
      <Toaster />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: /Continue with Google/ })
    await userEvent.click(button)
    await expect(
      await screen.findByText('Unable to sign in. Please try again.')
    ).toBeInTheDocument()
    await expect(button).toBeEnabled()
  }
}
