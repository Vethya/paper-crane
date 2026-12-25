import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn } from 'storybook/test'
import { RecoveryBanner } from './RecoveryBanner'

const meta = {
  title: 'Generator/RecoveryBanner',
  component: RecoveryBanner,
  tags: ['autodocs'],
  args: {
    recovery: {
      content: '{}',
      savedAt: Date.UTC(2026, 0, 15, 9, 30),
      serverIsNewer: false
    },
    onRestore: fn(),
    onDiscard: fn()
  }
} satisfies Meta<typeof RecoveryBanner>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Restore' }))
    await expect(args.onRestore).toHaveBeenCalledOnce()
    await userEvent.click(canvas.getByRole('button', { name: 'Discard' }))
    await expect(args.onDiscard).toHaveBeenCalledOnce()
  }
}
export const ServerIsNewer: Story = {
  args: { recovery: { ...meta.args.recovery, serverIsNewer: true } }
}
