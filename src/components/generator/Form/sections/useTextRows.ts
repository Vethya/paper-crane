import { useEffect, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

type TextListName =
  | `work.${number}.highlights`
  | `${'skills' | 'projects'}.${number}.keywords`

export const hasText = (text?: string | null) => !!text?.trim()

// The rows of a list of plain strings. useFieldArray cannot hold one: it drops
// blank strings, so with a blank row its edits would hit the wrong rows.
// Rows that keep turns down are not shown, and the next edit drops them.
export function useTextRows(
  name: TextListName,
  keep: (text: string) => boolean = () => true
) {
  const { getValues, setValue, setFocus } = useFormContext()
  // Renders again on a change. The hook's own value is late when name changes.
  useWatch({ name })
  const values = ((getValues(name) ?? []) as string[]).filter(keep)

  // One id per row, so that a moved row keeps its field.
  const nextId = useRef(0)
  const ids = useRef<string[]>([])
  while (ids.current.length < values.length)
    ids.current.push(`row-${nextId.current++}`)
  ids.current.length = values.length

  const focusLast = useRef(false)
  useEffect(() => {
    if (!focusLast.current) return
    focusLast.current = false
    setFocus(`${name}.${values.length - 1}`)
  }, [name, values.length, setFocus])

  const save = (next: string[]) => setValue(name, next, { shouldDirty: true })

  return {
    ids: ids.current,
    values,
    replace: save,
    append(text: string) {
      save([...values, text])
    },
    // Adds a blank row and puts the cursor in it.
    appendBlank() {
      focusLast.current = true
      save([...values, ''])
    },
    update(index: number, text: string) {
      save(values.map((value, i) => (i === index ? text : value)))
    },
    move(from: number, to: number) {
      ids.current = moved(ids.current, from, to)
      save(moved(values, from, to))
    },
    remove(index: number) {
      ids.current = ids.current.filter((_, i) => i !== index)
      save(values.filter((_, i) => i !== index))
    }
  }
}

function moved<T>(list: T[], from: number, to: number) {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
