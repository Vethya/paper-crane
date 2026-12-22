import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { seeded } from '@/stories/seed'
import { dragBy, LiveSections, sectionOrder } from '@/stories/sortableDrag'
import { Sidebar, MobileNav } from './Sidebar'

const meta = {
  component: Sidebar,
  tags: ['autodocs'],
  decorators: [seeded],
  args: {
    activeSection: 'work',
    onSectionChange: fn(),
    showComponents: true,
    onComponentsToggle: fn()
  }
} satisfies Meta<typeof Sidebar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const ComponentsOpen: Story = { args: { componentsOpen: true } }
export const Mobile: Story = {
  render: (args) => <MobileNav {...args} />,
  globals: { viewport: { value: 'mobile1', isRotated: false } }
}

// Dragging the first section's grip down two rows moves it to third place.
export const DragToReorder: Story = {
  decorators: [
    (Story) => (
      <LiveSections>
        <Story />
      </LiveSections>
    )
  ],
  play: async ({ canvasElement }) => {
    const [first, second, third] = sectionOrder(canvasElement)
    const handle = canvasElement.querySelector<HTMLElement>(
      `[aria-label="Drag ${first} to reorder"]`
    )!
    const row = handle.parentElement!.getBoundingClientRect().height
    await dragBy(handle, row * 2 + 4)
    // The drop has ended, so the order shown is the saved one, not the
    // order the list shows locally during a drag.
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-dragging]')).toBeNull()
    )
    await expect(sectionOrder(canvasElement).slice(0, 3)).toEqual([
      second,
      third,
      first
    ])
  }
}
