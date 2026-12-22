import { useEffect, type ReactNode } from 'react'
import { useSetAtom } from 'jotai'
import { formDataAtom, formSetValueAtom } from '@/atoms/formData'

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
