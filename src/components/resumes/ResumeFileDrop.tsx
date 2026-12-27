'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { UploadIcon } from '@/components/ui/icons'

function hasFiles(event: DragEvent) {
  return event.dataTransfer?.types.includes('Files') ?? false
}

// An open dialog (create, import, delete) owns the screen. The import dialog
// has its own drop zone.
function dialogOpen() {
  return !!document.querySelector('[role="dialog"][data-state="open"]')
}

// Lets the user drop a file anywhere on the page. While a file is dragged
// over the window, a full-page overlay says that dropping it will import it.
export function ResumeFileDrop({ onFile }: { onFile: (file: File) => void }) {
  const [active, setActive] = useState(false)
  const reduceMotion = useReducedMotion()
  const onFileRef = useRef(onFile)

  useEffect(() => {
    onFileRef.current = onFile
  })

  useEffect(() => {
    // dragenter and dragleave fire for every child element the file crosses,
    // so count them to know when it has left the window.
    let depth = 0

    function enter(event: DragEvent) {
      if (!hasFiles(event)) return
      depth++
      if (!dialogOpen()) setActive(true)
    }
    function over(event: DragEvent) {
      if (!hasFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    function leave(event: DragEvent) {
      if (!hasFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setActive(false)
    }
    function drop(event: DragEvent) {
      if (!hasFiles(event)) return
      depth = 0
      setActive(false)
      // The import dialog's own drop zone already handled this drop.
      if (event.defaultPrevented) return
      // Stop the browser from opening the file in place of the page.
      event.preventDefault()
      if (dialogOpen()) return
      const file = event.dataTransfer?.files[0]
      if (file) onFileRef.current(file)
    }

    window.addEventListener('dragenter', enter)
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [])

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          data-testid="resume-file-drop"
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-app-background/70 p-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <motion.div
            className="flex h-full max-h-[32rem] w-full max-w-5xl flex-col items-center justify-center gap-3 rounded-app-panel border-2 border-dashed border-app-borderStrong bg-app-surface/80 px-6 text-center"
            initial={reduceMotion ? false : { scale: 0.96, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            <motion.span
              className="flex h-14 w-14 items-center justify-center rounded-full bg-app-control text-white"
              animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            >
              <UploadIcon size={24} />
            </motion.span>
            <p className="text-lg font-semibold text-white">
              Drop to import your resume
            </p>
            <p className="text-sm text-slate-400">
              Release a{' '}
              <span className="font-medium text-slate-200">.json</span> file to
              open it in the import dialog
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
