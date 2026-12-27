import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { fn } from 'storybook/test'
import { TagOption } from './TagOption'

const meta = {
  component: TagOption,
  tags: ['autodocs'],
  args: {
    tag: { _id: 'tag-1', name: 'Remote', color: 'blue' },
    attached: false,
    tabIndex: 0,
    buttonRef: fn(),
    onFocus: fn(),
    onToggle: fn(),
    onEdit: fn(),
    onKeyDown: fn()
  },
  decorators: [
    (Story) => (
      <div className="w-20 rounded-app-card bg-popover p-1.5">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof TagOption>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Attached: Story = { args: { attached: true } }
export const LongName: Story = {
  args: { tag: { _id: 'tag-2', name: 'Enterprise software', color: 'orange' } }
}
