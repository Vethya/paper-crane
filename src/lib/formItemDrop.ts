// A form item dragged with the pointer can land outside its list, such as on
// the Components panel. Targets mark themselves with data-form-item-drop and
// listen for these events. Pointer drags fire no HTML5 drop events, so this
// finds the target under the pointer by hand.
export const FORM_ITEM_HOVER = 'formitemhover'
export const FORM_ITEM_DROP = 'formitemdrop'

export interface FormItemDropDetail {
  type: string
  content: unknown
}

type Point = { x: number; y: number }

let hovered: Element | null = null

function targetAt({ x, y }: Point) {
  return (
    document
      .elementsFromPoint(x, y)
      .find((element) => element.matches('[data-form-item-drop]')) ?? null
  )
}

// Tells the target under the pointer, and the one it left, about the hover.
export function hoverFormItem(point: Point | null) {
  const target = point ? targetAt(point) : null
  if (target === hovered) return
  hovered?.dispatchEvent(new CustomEvent(FORM_ITEM_HOVER, { detail: false }))
  target?.dispatchEvent(new CustomEvent(FORM_ITEM_HOVER, { detail: true }))
  hovered = target
}

// Returns true when a target under the pointer took the item.
export function dropFormItem(point: Point, detail: FormItemDropDetail) {
  hoverFormItem(null)
  const target = targetAt(point)
  if (!target) return false
  target.dispatchEvent(new CustomEvent(FORM_ITEM_DROP, { detail }))
  return true
}
