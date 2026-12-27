import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor, within } from 'storybook/test'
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

// The grip also works without dragging: arrow keys, or a click for a menu.
export const MoveWithoutDragging: Story = {
  play: async ({ userEvent }) => {
    const dialog = await waitFor(() => document.querySelector('[role=dialog]')!)
    const [first, second, third] = sectionOrder(dialog)
    const grip = dialog.querySelector<HTMLElement>(
      `[aria-label="Drag ${first} to reorder"]`
    )!
    grip.focus()
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() =>
      expect(sectionOrder(dialog).slice(0, 3)).toEqual([second, first, third])
    )
    await waitFor(() => expect(grip).toHaveFocus())

    await userEvent.click(grip)
    await userEvent.click(
      await within(document.body).findByRole('menuitem', { name: 'Move up' })
    )
    await waitFor(() =>
      expect(sectionOrder(dialog).slice(0, 3)).toEqual([first, second, third])
    )
  }
}
