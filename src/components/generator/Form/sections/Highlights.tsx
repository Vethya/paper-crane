'use client'

import { useEffect, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useAtom, useAtomValue } from 'jotai'
import { CloseIcon, PlusIcon } from '@/components/ui/icons'
import { EditReviewActions } from '../../../core/EditReviewActions'
import { Textarea } from '../../../core/Input'
import { BoldHint } from '../../../core/BoldHint'
import { Label } from '../../../ui/label'
import { Button } from '@/components/ui/button'
import {
  SortableHandle,
  SortableLift,
  SortableList
} from '@/components/ui/sortable-list'
import {
  agentPendingEditsAtom,
  type FieldEdit
} from '../../../../atoms/agentEdits'
import { formSetValueAtom } from '../../../../atoms/formData'
import { useAdvanceFocusedEdit } from '../../../../hooks/useAdvanceFocusedEdit'
import { cn } from '@/lib/utils'

interface HighlightsProps {
  label: string
  name: `work.${number}.highlights`
  placeholder: string
  className?: string
}

// The rows of a list of plain strings. useFieldArray cannot hold one: it drops
// blank strings, so with a blank row its edits would hit the wrong rows.
function useTextRows(name: HighlightsProps['name']) {
  const { getValues, setValue, setFocus } = useFormContext()
  // Renders again on a change. The hook's own value is late when name changes.
  useWatch({ name })
  const values: string[] = getValues(name) ?? []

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
    append() {
      focusLast.current = true
      save([...values, ''])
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

export default function Highlights({
  name,
  label,
  placeholder,
  className
}: HighlightsProps) {
  const { ids, append, move, remove } = useTextRows(name)
  const [pendingEdits, setPendingEdits] = useAtom(agentPendingEditsAtom)
  const formSetValue = useAtomValue(formSetValueAtom)
  const advanceFocusedEdit = useAdvanceFocusedEdit()

  const getFieldEdit = (index: number): FieldEdit | undefined =>
    pendingEdits.find(
      (e): e is FieldEdit =>
        e.type === 'set' &&
        e.fieldPath === `${name}.${index}` &&
        e.status === 'pending'
    )

  const handleApprove = (edit: FieldEdit) => {
    advanceFocusedEdit(edit.id)
    setPendingEdits((prev) =>
      prev.map((e) => (e.id === edit.id ? { ...e, status: 'approved' } : e))
    )
  }

  const handleReject = (edit: FieldEdit) => {
    if (!formSetValue) return
    advanceFocusedEdit(edit.id)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    formSetValue(edit.fieldPath as any, (edit.originalValue ?? '') as string, {
      shouldDirty: true,
      shouldValidate: true
    })
    setPendingEdits((prev) =>
      prev.map((e) => (e.id === edit.id ? { ...e, status: 'rejected' } : e))
    )
  }

  return (
    <div className={className}>
      <Label className="mb-1.5">{label}</Label>
      <SortableList
        ids={ids}
        onMove={move}
        plain
        itemClassName="group/highlight mb-[7px] flex items-start gap-[5px]"
      >
        {(_, i) => {
          const edit = getFieldEdit(i)

          return (
            <>
              <SortableHandle
                label={`Reorder ${label.toLowerCase()} ${i + 1}`}
                className="-ml-1 -mr-px mt-1 opacity-60 transition-[color,background-color,opacity] focus-visible:opacity-100 group-hover/highlight:opacity-100 data-[state=open]:opacity-100"
              />
              <div className="min-w-0 flex-1" data-field-path={`${name}.${i}`}>
                {/* Only the field lifts, so no box cuts through the grip. */}
                <SortableLift
                  className={cn(
                    'rounded-app-button',
                    edit && 'review-field-highlight'
                  )}
                >
                  <Textarea
                    name={`${name}.${i}`}
                    aria-label={`${label} ${i + 1}`}
                    placeholder={placeholder}
                    rows={2}
                    className="min-h-[3.8125rem] [field-sizing:content]"
                    boldShortcut
                  />
                </SortableLift>
                {edit && (
                  <EditReviewActions
                    reason={edit.reason}
                    onKeep={() => handleApprove(edit)}
                    onRestore={() => handleReject(edit)}
                  />
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
                onClick={() => remove(i)}
                className="mt-1 focus-visible:opacity-100 group-hover/highlight:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0"
              >
                <CloseIcon />
              </Button>
            </>
          )
        }}
      </SortableList>
      <Button type="button" variant="secondary" size="sm" onClick={append}>
        <PlusIcon weight="bold" />
        Add highlight
      </Button>
      <BoldHint />
    </div>
  )
}
