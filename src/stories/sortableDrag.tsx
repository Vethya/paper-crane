import { useEffect, type ReactNode } from 'react'
import { useSetAtom } from 'jotai'
import type { Decorator } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { formDataAtom, formSetValueAtom } from '@/atoms/formData'
import { FormFixture } from '@/stories/fixtures/FormFixture'
import { fullResume } from '@/stories/fixtures/resume'
import type { FormValues } from '@/types'

// The seeded form does not feed changes back into formDataAtom. This harness
// writes each setValue into it, as the real form's watcher does.
export function LiveSections({ children }: { children: ReactNode }) {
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
export async function dragBy(handle: HTMLElement, dy: number, dx = 0) {
  const box = handle.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const at = (clientY: number, buttons = 1, clientX = x) => ({
    bubbles: true,
    cancelable: true,
    clientX,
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
      new PointerEvent(
        'pointermove',
        at(y + (dy * step) / 15, 1, x + (dx * step) / 15)
      )
    )
  }
  await nextFrame()
  window.dispatchEvent(new PointerEvent('pointerup', at(y + dy, 0, x + dx)))
}

// The section labels in on-screen order, read from the grips.
export const sectionOrder = (root: ParentNode) =>
  Array.from(root.querySelectorAll('[aria-label^="Drag "]')).map((handle) =>
    handle.getAttribute('aria-label')!.replace(/^Drag (.*) to reorder$/, '$1')
  )

// Seeds a form array with these items, so a drag has rows to pass.
export const withItems = (
  field: keyof FormValues,
  items: unknown[]
): Decorator[] => [
  (Story) => (
    <FormFixture values={{ ...fullResume, [field]: items } as FormValues}>
      <Story />
    </FormFixture>
  )
]

// The collapsible form items' titles, in on-screen order.
export const itemTitles = (root: HTMLElement) =>
  Array.from(
    root.querySelectorAll('button[aria-expanded]:not([aria-label])')
  ).map((button) => button.querySelector('span span')?.textContent)

// Drags the first form item's grip past the next two, so it ends third.
export async function dragFirstItemToThird({
  canvasElement,
  canvas,
  userEvent
}: {
  canvasElement: HTMLElement
  canvas: { queryAllByLabelText: (label: string) => HTMLElement[] }
  userEvent: { click: (element: Element) => Promise<void> }
}) {
  // Collapse the open item so all rows are the same height.
  const [open] = canvas.queryAllByLabelText('Collapse item')
  if (open) await userEvent.click(open)
  const [a, b, c] = itemTitles(canvasElement)
  const [first, , third] = canvasElement.querySelectorAll<HTMLElement>(
    '[aria-label="Drag to reorder"]'
  )
  const distance =
    third.getBoundingClientRect().top - first.getBoundingClientRect().top
  await dragBy(first, distance + 20)
  await waitFor(() => expect(itemTitles(canvasElement)).toEqual([b, c, a]))
}
