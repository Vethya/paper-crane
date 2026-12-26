import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { fn } from 'storybook/test'
import * as B from './Button'

const meta = {
  title: 'Core/Button',
  component: B.AddButton,
  tags: ['autodocs'],
  args: { children: 'Add work experience', onClick: fn() }
} satisfies Meta<typeof B.AddButton>
export default meta
type Story = StoryObj<typeof meta>

export const Add: Story = {}
export const Icon: Story = {
  render: (args) => <B.IconButton {...args} />,
  args: { children: '+', 'aria-label': 'Add work experience' }
}
