import { useEffect, RefObject } from 'react'

export function useOnClickOutside<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: () => void
) {
  useEffect(() => {
    function listener(e: PointerEvent) {
      if (!ref.current || ref.current.contains(e.target as Node)) return
      handler()
    }
    // Capture runs before a dialog on top reacts to the same press and closes.
    document.addEventListener('pointerdown', listener, true)
    return () => document.removeEventListener('pointerdown', listener, true)
  }, [ref, handler])
}
