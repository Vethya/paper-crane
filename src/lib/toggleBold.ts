export type BoldEdit = {
  value: string
  selectionStart: number
  selectionEnd: number
}

const MARKER = '**'

// Markers inside the selection win over markers sitting just outside it, so
// selecting **text** and selecting the inner text both remove the markers.
export function toggleBold(
  value: string,
  selectionStart: number,
  selectionEnd: number
): BoldEdit {
  if (selectionStart === selectionEnd) {
    return {
      value:
        value.slice(0, selectionStart) +
        MARKER +
        MARKER +
        value.slice(selectionEnd),
      selectionStart: selectionStart + MARKER.length,
      selectionEnd: selectionStart + MARKER.length
    }
  }

  const selected = value.slice(selectionStart, selectionEnd)
  if (
    selected.length >= MARKER.length * 2 &&
    selected.startsWith(MARKER) &&
    selected.endsWith(MARKER)
  ) {
    const inner = selected.slice(MARKER.length, -MARKER.length)
    return {
      value: value.slice(0, selectionStart) + inner + value.slice(selectionEnd),
      selectionStart,
      selectionEnd: selectionStart + inner.length
    }
  }

  const opensBefore =
    selectionStart >= MARKER.length &&
    value.slice(selectionStart - MARKER.length, selectionStart) === MARKER
  const closesAfter =
    value.slice(selectionEnd, selectionEnd + MARKER.length) === MARKER
  if (opensBefore && closesAfter) {
    return {
      value:
        value.slice(0, selectionStart - MARKER.length) +
        selected +
        value.slice(selectionEnd + MARKER.length),
      selectionStart: selectionStart - MARKER.length,
      selectionEnd: selectionEnd - MARKER.length
    }
  }

  return {
    value:
      value.slice(0, selectionStart) +
      MARKER +
      selected +
      MARKER +
      value.slice(selectionEnd),
    selectionStart: selectionStart + MARKER.length,
    selectionEnd: selectionEnd + MARKER.length
  }
}

type BoldKeyEvent = {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  preventDefault: () => void
  currentTarget: HTMLTextAreaElement
}

// register() reads the textarea's live value, so write the DOM node before
// onChange. Restore the caret after render, which otherwise leaves it at the end.
export function onBoldKeyDown(
  event: BoldKeyEvent,
  onChange: (event: { target: HTMLTextAreaElement; type: string }) => void
) {
  if (event.altKey || event.shiftKey) return
  if (!event.metaKey && !event.ctrlKey) return
  if (event.key !== 'b' && event.key !== 'B') return

  event.preventDefault()
  const element = event.currentTarget
  const next = toggleBold(
    element.value,
    element.selectionStart ?? 0,
    element.selectionEnd ?? 0
  )
  element.value = next.value
  onChange({ target: element, type: 'change' })
  const restore = () =>
    element.setSelectionRange(next.selectionStart, next.selectionEnd)
  restore()
  requestAnimationFrame(restore)
}
