import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { seeded } from '@/stories/seed'
import { dragBy, LiveSections, sectionOrder } from '@/stories/sortableDrag'
import { SectionOrderDialog } from './SectionOrderDialog'

const meta = {
  component: SectionOrderDialog,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <LiveSections>
        <Story />
      </LiveSections>
    ),
    seeded
  ],
  args: { open: true, onOpenChange: fn() },
  globals: { viewport: { value: 'mobile1', isRotated: false } }
} satisfies Meta<typeof SectionOrderDialog>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

// Dragging the first section's grip down two rows moves it to third place.
export const DragToReorder: Story = {
  play: async () => {
    const dialog = await waitFor(() => document.querySelector('[role=dialog]')!)
    const [first, second, third] = sectionOrder(dialog)
    const handle = dialog.querySelector<HTMLElement>(
      `[aria-label="Drag ${first} to reorder"]`
    )!
    const row = handle.closest('li')!.getBoundingClientRect().height
    await dragBy(handle, row * 2 + 8)
    // The drop has ended, so the order shown is the saved one, not the
    // order the list shows locally during a drag.
    await waitFor(() =>
      expect(dialog.querySelector('[data-dragging]')).toBeNull()
    )
    await expect(sectionOrder(dialog).slice(0, 3)).toEqual([
      second,
      third,
      first
    ])
  }
}
