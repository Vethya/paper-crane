import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { useEffect, type ReactNode } from 'react'
import { useSetAtom } from 'jotai'
import { seeded } from '@/stories/seed'
import { formDataAtom, formSetValueAtom } from '@/atoms/formData'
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

// The seeded form does not feed changes back into formDataAtom. This harness
// writes each setValue into it, as the real form's watcher does.
function LiveSections({ children }: { children: ReactNode }) {
  const setFormData = useSetAtom(formDataAtom)
  const setSetValue = useSetAtom(formSetValueAtom)
  useEffect(() => {
    setSetValue(
      () => (name: string, value: unknown) =>
        setFormData((data) => (data ? { ...data, [name]: value } : data))
    )
  }, [setFormData, setSetValue])
  return children
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

// Drags with pointer events, like a mouse or a finger on the grip.
async function dragBy(handle: HTMLElement, dy: number) {
  const box = handle.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const at = (clientY: number, buttons = 1) => ({
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    button: 0,
    buttons
  })
  handle.dispatchEvent(new PointerEvent('pointerdown', at(y)))
  for (let step = 1; step <= 15; step++) {
    await nextFrame()
    window.dispatchEvent(
      new PointerEvent('pointermove', at(y + (dy * step) / 15))
    )
  }
  await nextFrame()
  window.dispatchEvent(new PointerEvent('pointerup', at(y + dy, 0)))
}

const sectionOrder = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('[aria-label^="Drag "]')).map((handle) =>
    handle.getAttribute('aria-label')!.replace(/^Drag (.*) to reorder$/, '$1')
  )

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
