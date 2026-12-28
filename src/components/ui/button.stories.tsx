import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn } from 'storybook/test'
import { Button } from './button'

const meta = {
  title: 'UI/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Save resume', onClick: fn() }
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Destructive: Story = { args: { variant: 'destructive' } }
export const Secondary: Story = { args: { variant: 'secondary' } }
export const Ghost: Story = { args: { variant: 'ghost' } }
export const GhostDestructive: Story = {
  args: { variant: 'ghost-destructive' }
}
export const Small: Story = { args: { size: 'sm' } }
export const Icon: Story = {
  args: { size: 'icon', children: '+', 'aria-label': 'Add resume' }
}
export const Disabled: Story = { args: { disabled: true } }

// The spinner takes the label's place, so the button keeps its size.
export const Loading: Story = {
  render: (args) => (
    <div className="flex gap-2">
      <Button {...args} loading={false} />
      <Button {...args} loading />
    </div>
  ),
  play: async ({ args, canvas }) => {
    const [idle, loading] = canvas.getAllByRole('button')
    await expect(loading.offsetWidth).toBe(idle.offsetWidth)
    await expect(idle).toBeEnabled()
    await expect(loading).toBeDisabled()
    await expect(loading).toHaveAttribute('aria-busy', 'true')
    loading.click()
    await expect(args.onClick).not.toHaveBeenCalled()
  }
}
export const AsChild: Story = {
  args: { asChild: true, children: <a href="#resume">Open resume</a> }
}
// A link cannot load, and must stay the only child.
export const AsChildIgnoresLoading: Story = {
  args: { ...AsChild.args, loading: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link')).toHaveTextContent(/^Open resume$/)
  }
}
