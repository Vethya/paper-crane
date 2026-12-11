import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { LoadingLabel } from './loading-label'

const meta = {
  title: 'UI/LoadingLabel',
  component: LoadingLabel,
  args: { loading: false, children: 'Save' },
  render: (args) => (
    <button
      type="button"
      aria-busy={args.loading}
      className="inline-flex h-9 items-center gap-2 rounded-app-button bg-white px-4 text-sm font-medium text-app-background"
    >
      <LoadingLabel {...args} />
    </button>
  )
} satisfies Meta<typeof LoadingLabel>
export default meta
type Story = StoryObj<typeof meta>

export const Idle: Story = {}

// The spinner turns once a second, like most apps. The fade between the
// label and the spinner must not change the spin speed.
export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvasElement }) => {
    const spinner = canvasElement.querySelector('svg')!
    await expect(getComputedStyle(spinner).animationDuration).toBe('1s')
  }
}
