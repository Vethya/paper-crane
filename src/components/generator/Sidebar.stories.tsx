import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor, within } from 'storybook/test'
import { seeded } from '@/stories/seed'
import { dragBy, LiveSections } from '@/stories/sortableDrag'
import { Sidebar, MobileNav } from './Sidebar'

const meta = {
  component: Sidebar,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-md xl:w-[6.125rem]">
        <Story />
      </div>
    ),
    seeded
  ],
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

// The movable sections, in on-screen order.
const railOrder = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('nav button'))
    .map((button) => button.textContent!)
    .filter((label) => /Education|Work|Skills|Projects|Awards/.test(label))

// A section button itself is dragged. Moving the first one down two rows puts
// it third, and letting go does not also open it.
export const DragToReorder: Story = {
  decorators: [
    (Story) => (
      <LiveSections>
        <Story />
      </LiveSections>
    )
  ],
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const [first, second, third] = railOrder(canvasElement)
    const button = canvas.getByRole('button', { name: first })
    await userEvent.click(button)
    await expect(args.onSectionChange).toHaveBeenCalledOnce()

    await dragBy(button, button.getBoundingClientRect().height * 2 + 8)
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
    // The drop has ended, so the order shown is the saved one, not the
    // order the list shows locally during a drag.
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-dragging]')).toBeNull()
    )
    await expect(railOrder(canvasElement).slice(0, 3)).toEqual([
      second,
      third,
      first
    ])
    await expect(args.onSectionChange).toHaveBeenCalledOnce()
  }
}

export const HintUntilFirstDrag: Story = {
  beforeEach: () => localStorage.removeItem('has-dragged'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: 'Education' }))
    await expect(
      await within(document.body).findByRole('tooltip')
    ).toHaveTextContent('Drag to rearrange')
  }
}
