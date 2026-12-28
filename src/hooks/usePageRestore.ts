import { useEffect } from 'react'

/**
 * Runs when the browser's Back button shows this page again just as it was
 * left, with its state kept. A button that was loading would load forever.
 *
 * @param onRestore Resets that state. Must not change between renders.
 */
export function usePageRestore(onRestore: () => void) {
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) onRestore()
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [onRestore])
}
