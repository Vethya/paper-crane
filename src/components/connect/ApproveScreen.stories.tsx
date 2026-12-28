import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, mocked, waitFor } from 'storybook/test'
import { authClient } from '@/db/auth-client'
import { CLAUDE_CLIENT_ID } from '@/lib/mcpAuth'
import { ApproveScreen } from './ApproveScreen'
import { ExpiredLink } from './ConnectCard'

const picture =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#7c9cbf"/><circle cx="16" cy="13" r="6" fill="#fff"/><path d="M4 32a12 12 0 0 1 24 0z" fill="#fff"/></svg>'
  )

const meta = {
  component: ApproveScreen,
  parameters: { layout: 'fullscreen' },
  args: {
    clientId: CLAUDE_CLIENT_ID,
    redirectUri: 'https://claude.ai/api/mcp/auth_callback',
    scope: 'resumes:read resumes:write offline_access'
  },
  beforeEach: () => {
    mocked(authClient.oauth2.publicClient).mockResolvedValue({ data: null })
    mocked(authClient.oauth2.consent).mockReset()
  }
} satisfies Meta<typeof ApproveScreen>
export default meta
type Story = StoryObj<typeof meta>

export const Claude: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Connect Claude to Paper Crane' })
    ).toBeVisible()
    await expect(canvas.getByText('jordan@example.com')).toBeVisible()
    await expect(canvas.getByText('JD')).toBeVisible()
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3)
    await expect(canvas.queryByText(/do not know this app/)).toBeNull()

    const deny = canvas.getByRole('button', { name: 'Deny' })
    const allow = canvas.getByRole('button', { name: 'Allow' })
    await expect(deny.offsetHeight).toBe(allow.offsetHeight)
    await expect(deny.offsetWidth).toBe(allow.offsetWidth)
  }
}

export const ClaudeCode: Story = {
  args: {
    clientId: 'https://claude.ai/oauth/claude-code-client-metadata',
    redirectUri: 'http://localhost:54321/callback'
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', {
        name: 'Connect Claude Code to Paper Crane'
      })
    ).toBeVisible()
    await expect(canvasElement.querySelector('[fill="#D97757"]')).toBeVisible()
    await expect(canvas.queryByText(/do not know this app/)).toBeNull()
    await expect(canvas.getByText('localhost:54321')).toBeVisible()
  }
}

export const ProfilePicture: Story = {
  parameters: {
    session: {
      data: {
        user: {
          id: 'story-user',
          name: 'Jordan Diaz',
          email: 'jordan@example.com',
          image: picture
        }
      },
      isPending: false
    }
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('img', { name: 'Jordan Diaz' })
    ).toHaveAttribute('src', picture)
  }
}

export const BrokenPictureShowsInitials: Story = {
  parameters: {
    session: {
      data: {
        user: {
          id: 'story-user',
          name: 'Jordan Diaz',
          email: 'jordan@example.com',
          image: 'data:image/png;base64,broken'
        }
      },
      isPending: false
    }
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('JD')).toBeVisible()
  }
}

// Any app can call itself Claude. Only the real client ID gets the logo.
export const UnknownAppNamedClaude: Story = {
  args: {
    clientId: 'https://not-claude.example/client.json',
    redirectUri: 'http://localhost:4000/callback'
  },
  beforeEach: () => {
    mocked(authClient.oauth2.publicClient).mockResolvedValue({
      data: { client_name: 'Claude' }
    })
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      await canvas.findByRole('heading', {
        name: 'Connect Claude to Paper Crane'
      })
    ).toBeVisible()
    await expect(canvas.getByText(/do not know this app/)).toBeVisible()
    await expect(canvas.getByText('not-claude.example')).toBeVisible()
    await expect(canvas.getByText('localhost:4000')).toBeVisible()
    await expect(canvasElement.querySelector('[fill="#D97757"]')).toBeNull()
  }
}

export const Fails: Story = {
  beforeEach: () => {
    mocked(authClient.oauth2.consent).mockResolvedValue({
      data: null,
      error: { message: 'The server did not answer.' }
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'The server did not answer.'
    )
    await expect(authClient.oauth2.consent).toHaveBeenCalledWith({
      accept: true
    })
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeEnabled()
  }
}

export const ExpiresWhileOpen: Story = {
  beforeEach: () => {
    mocked(authClient.oauth2.consent).mockResolvedValue({
      data: null,
      error: { error: 'invalid_signature' }
    })
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Deny' }))
    await waitFor(() =>
      expect(
        canvas.getByRole('heading', { name: 'This link has expired' })
      ).toBeVisible()
    )
    await expect(canvas.queryByRole('button', { name: 'Allow' })).toBeNull()
  }
}

export const Expired: Story = {
  render: () => <ExpiredLink />,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('link', { name: 'Go to My Resumes' })
    ).toHaveAttribute('href', '/resumes')
  }
}

export const OnlyTheClickedButtonLoads: Story = {
  beforeEach: () => {
    mocked(authClient.oauth2.consent).mockReturnValue(new Promise(() => {}))
  },
  play: async ({ canvas, userEvent }) => {
    const deny = canvas.getByRole('button', { name: /Deny/ })
    const allow = canvas.getByRole('button', { name: /Allow/ })
    await userEvent.click(deny)
    await expect(deny).toHaveAttribute('aria-busy', 'true')
    await expect(allow).toHaveAttribute('aria-busy', 'false')
    await expect(allow).toBeDisabled()

    // The Back button shows the page as it was left.
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true })
    )
    await waitFor(() => expect(allow).toBeEnabled())
    await expect(deny).toBeEnabled()
  }
}

export const ServerUnreachable: Story = {
  beforeEach: () => {
    mocked(authClient.oauth2.consent).mockRejectedValue(new TypeError())
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Allow' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Try connecting again.'
    )
    await expect(canvas.getByRole('button', { name: 'Allow' })).toBeEnabled()
    await expect(canvas.getByRole('button', { name: 'Deny' })).toBeEnabled()
  }
}
