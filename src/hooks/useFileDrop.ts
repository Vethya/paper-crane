import { useEffect, useRef, useState } from 'react'

// 'page': a file is over the window. 'target': it is over the drop target.
type FileDrag = 'page' | 'target' | null

const hasFiles = (event: DragEvent) =>
  event.dataTransfer?.types.includes('Files') ?? false

// An open dialog covers the target, so nothing can be dropped on it.
const dialogOpen = () =>
  !!document.querySelector('[role$="dialog"][data-state="open"]')

/**
 * Lets the user drop files from outside the page on the element with `ref`.
 * A drop anywhere else does nothing, where the browser would open the file.
 */
export function useFileDrop<T extends HTMLElement>(
  onDrop: (files: File[]) => void,
  disabled: boolean
) {
  const ref = useRef<T>(null)
  const [drag, setDrag] = useState<FileDrag>(null)
  const latest = useRef({ onDrop, disabled })

  useEffect(() => {
    latest.current = { onDrop, disabled }
  })

  useEffect(() => {
    // Chrome also reports 'Files' for an image dragged from the page itself.
    let fromPage = false
    let entered: EventTarget | null = null

    const ignored = (event: DragEvent) => fromPage || !hasFiles(event)

    function locate(event: DragEvent): FileDrag {
      if (latest.current.disabled || dialogOpen()) return null
      return ref.current?.contains(event.target as Node) ? 'target' : 'page'
    }
    function start() {
      fromPage = true
    }
    function end() {
      fromPage = false
    }
    function enter(event: DragEvent) {
      if (!ignored(event)) entered = event.target
    }
    function over(event: DragEvent) {
      if (ignored(event)) return
      event.preventDefault()
      const next = locate(event)
      event.dataTransfer!.dropEffect = next === 'target' ? 'copy' : 'none'
      setDrag(next)
    }
    function leave(event: DragEvent) {
      // The next element is entered before the last one is left, so leaving
      // the newest one means the file left the window or was cancelled.
      if (event.target === entered) setDrag(null)
    }
    function drop(event: DragEvent) {
      if (ignored(event)) return
      event.preventDefault()
      setDrag(null)
      const files = Array.from(event.dataTransfer!.files)
      if (files.length && locate(event) === 'target')
        latest.current.onDrop(files)
    }

    const controller = new AbortController()
    const { signal } = controller
    window.addEventListener('dragstart', start, { signal })
    window.addEventListener('dragend', end, { signal })
    window.addEventListener('dragenter', enter, { signal })
    window.addEventListener('dragover', over, { signal })
    window.addEventListener('dragleave', leave, { signal })
    window.addEventListener('drop', drop, { signal })
    return () => controller.abort()
  }, [])

  return { ref, drag }
}
