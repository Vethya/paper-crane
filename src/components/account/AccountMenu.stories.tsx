import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { AccountMenu } from './AccountMenu'

const meta = {
  component: AccountMenu,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="flex h-72 w-52 items-end">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof AccountMenu>
export default meta
type Story = StoryObj<typeof meta>

export const Avatar: Story = {}
export const Row: Story = {
  args: { row: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Jordan Diaz')).toBeVisible()
  }
}
export const SignedOut: Story = {
  parameters: { session: { data: null, isPending: false } }
}

export const OpensConnectedApps: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Connected apps' })
    )
    const dialog = await screen.findByRole('dialog', { name: 'Connected apps' })
    await waitFor(() => expect(dialog).toBeVisible())
  }
}

export const AsksBeforeLoggingOut: Story = {
  args: { row: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Log out' })
    )
    const dialog = await screen.findByRole('dialog', { name: 'Log out?' })
    await waitFor(() => expect(dialog).toBeVisible())
  }
}
