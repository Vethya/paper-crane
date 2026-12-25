import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, mocked, screen, waitFor, within } from 'storybook/test'
import { Toaster } from '@/components/ui/sonner'
import { authClient } from '@/db/auth-client'
import { CLAUDE_CLIENT_ID } from '@/lib/mcpAuth'
import { ConnectedAppsDialog } from './ConnectedAppsDialog'

const claude = {
  clientId: CLAUDE_CLIENT_ID,
  scopes: ['resumes:read', 'resumes:write', 'offline_access']
}

/** Waits for the fade-in to finish. */
const expectVisible = (element: HTMLElement) =>
  waitFor(() => expect(element).toBeVisible())

/** Answers the removal request, and leaves every other request alone. */
function answerRemoval(answer: () => Promise<Response>) {
  const original = globalThis.fetch
  const removal = fn(answer)
  globalThis.fetch = (input, init) =>
    init?.method === 'DELETE' ? removal() : original(input, init)
  return () => {
    globalThis.fetch = original
  }
}

const meta = {
  component: ConnectedAppsDialog,
  parameters: { layout: 'fullscreen' },
  args: { open: true, onOpenChange: fn() },
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster />
      </>
    )
  ]
} satisfies Meta<typeof ConnectedAppsDialog>
export default meta
type Story = StoryObj<typeof meta>

export const NotConnected: Story = {
  parameters: { apiData: [] },
  play: async () => {
    await expect(await screen.findAllByRole('listitem')).toHaveLength(1)
    const link = await screen.findByRole('link', { name: 'Connect Claude' })
    await expect(link).toHaveAttribute('href', '/connect/claude')
    await expect(link).toHaveAttribute('target', '_blank')
  }
}

export const Connected: Story = {
  parameters: { apiData: [claude] },
  play: async () => {
    await expectVisible(
      await screen.findByRole('button', { name: 'Remove Claude' })
    )
    await expectVisible(screen.getByText('Can read and edit your resumes'))
    await expect(screen.queryByRole('link')).toBeNull()
  }
}

// Claude Code connects from the terminal, so it has no Connect button here.
export const ClaudeCode: Story = {
  parameters: {
    apiData: [
      {
        clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
        scopes: ['resumes:read', 'resumes:write']
      }
    ]
  },
  play: async () => {
    await expectVisible(
      await screen.findByRole('button', { name: 'Remove Claude Code' })
    )
    await expect(
      screen.getByRole('link', { name: 'Connect Claude' })
    ).toBeVisible()
    await expect(document.querySelectorAll('[fill="#D97757"]')).toHaveLength(2)
  }
}

// It called itself Claude, so its address shows, and Claude stays separate.
export const UnknownApp: Story = {
  parameters: {
    apiData: [
      claude,
      {
        clientId: 'https://not-claude.example/client.json',
        scopes: ['resumes:read']
      }
    ]
  },
  beforeEach: () => {
    mocked(authClient.oauth2.publicClient).mockResolvedValue({
      data: { client_name: 'Claude' }
    })
  },
  play: async () => {
    await expectVisible(
      await screen.findByText('Can read your resumes. From not-claude.example')
    )
    await expect(screen.getAllByRole('listitem')).toHaveLength(2)
  }
}

export const Loading: Story = { parameters: { apiLoading: true } }

export const LoadFails: Story = {
  parameters: { apiError: true },
  play: async () => {
    await expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load your connected apps.'
    )
    await expectVisible(screen.getByRole('button', { name: 'Try again' }))
  }
}

export const AsksBeforeRemoving: Story = {
  parameters: { apiData: [claude] },
  play: async ({ userEvent }) => {
    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove Claude' })
    )
    await expectVisible(
      await screen.findByRole('dialog', { name: 'Remove Claude?' })
    )
  }
}

export const Removes: Story = {
  parameters: { apiData: [claude] },
  beforeEach: () =>
    answerRemoval(async () => new Response(null, { status: 204 })),
  play: async ({ userEvent }) => {
    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove Claude' })
    )
    const confirm = await screen.findByRole('dialog', {
      name: 'Remove Claude?'
    })
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Remove' })
    )
    await expectVisible(
      await screen.findByRole('link', { name: 'Connect Claude' })
    )
  }
}

export const RemovalFails: Story = {
  parameters: { apiData: [claude] },
  beforeEach: () =>
    answerRemoval(async () => new Response(null, { status: 503 })),
  play: async ({ userEvent }) => {
    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove Claude' })
    )
    const confirm = await screen.findByRole('dialog', {
      name: 'Remove Claude?'
    })
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Remove' })
    )
    await expectVisible(
      await screen.findByText('Could not remove Claude. Try again.')
    )
    await waitFor(() =>
      expect(
        within(confirm).getByRole('button', { name: 'Cancel' })
      ).toBeEnabled()
    )
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'Cancel' })
    )
    await expectVisible(
      await screen.findByRole('button', { name: 'Remove Claude' })
    )
  }
}
