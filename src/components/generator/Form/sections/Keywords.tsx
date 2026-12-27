'use client'

import { useEffect, useRef, useState } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { useAtom } from 'jotai'
import { CloseIcon } from '@/components/ui/icons'
import { EditReviewActions } from '../../../core/EditReviewActions'
import { IconButton } from '../../../core/Button'
import { FormInput } from '../../../core/FormInput'
import {
  agentPendingEditsAtom,
  type FieldEdit
} from '../../../../atoms/agentEdits'
import { useAdvanceFocusedEdit } from '../../../../hooks/useAdvanceFocusedEdit'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

interface KeywordProps {
  label: string
  name: `${'skills' | 'projects'}.${number}.keywords`
  placeholder: string
  className?: string
}

export default function Keywords({
  name,
  label,
  placeholder,
  className
}: KeywordProps) {
  const { getValues } = useFormContext()
  const { fields, append, remove, replace, update } = useFieldArray({
    name
  })
  const [pendingEdits, setPendingEdits] = useAtom(agentPendingEditsAtom)
  const advanceFocusedEdit = useAdvanceFocusedEdit()
  const appliedEditId = useRef<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  // update() gives the edited chip a new key, so the list restores its focus.
  const refocusIndex = useRef<number | null>(null)

  useEffect(() => {
    const index = refocusIndex.current
    if (index === null) return
    refocusIndex.current = null
    listRef.current
      ?.querySelectorAll<HTMLElement>('[data-keyword-text]')
      [index]?.focus()
  }, [fields])

  const fieldEdit = pendingEdits.find(
    (e): e is FieldEdit =>
      e.type === 'set' && e.fieldPath === name && e.status === 'pending'
  )

  useEffect(() => {
    if (!fieldEdit || appliedEditId.current === fieldEdit.id) return
    if (Array.isArray(fieldEdit.newValue)) {
      appliedEditId.current = fieldEdit.id
      replace(fieldEdit.newValue as string[])
    }
  }, [fieldEdit, replace])

  const handleApprove = () => {
    if (!fieldEdit) return
    advanceFocusedEdit(fieldEdit.id)
    appliedEditId.current = null
    setPendingEdits((prev) =>
      prev.map((e) =>
        e.id === fieldEdit.id ? { ...e, status: 'approved' } : e
      )
    )
  }

  const handleReject = () => {
    if (!fieldEdit) return
    advanceFocusedEdit(fieldEdit.id)
    const original = fieldEdit.originalValue
    appliedEditId.current = null
    replace(Array.isArray(original) ? (original as string[]) : [])
    setPendingEdits((prev) =>
      prev.map((e) =>
        e.id === fieldEdit.id ? { ...e, status: 'rejected' } : e
      )
    )
  }

  return (
    <div className={twMerge(clsx('min-w-0', className))} data-field-path={name}>
      <label className="mb-1.5 inline-block text-[13px] font-medium text-slate-400">
        {label}
      </label>
      <FormInput onSubmit={append} />
      <div
        className={clsx(
          'mt-2 rounded-app-button transition-shadow',
          fieldEdit && 'review-field-highlight p-2'
        )}
      >
        <div
          ref={listRef}
          className="flex w-full min-w-0 max-w-full flex-wrap items-start gap-1.5 overflow-hidden"
        >
          {fields.map((field, i) => (
            <KeywordChip
              key={field.id}
              value={getValues(`${name}.${i}`)}
              editable={!fieldEdit}
              onChange={(value, returnFocus) => {
                if (returnFocus) refocusIndex.current = i
                update(i, value)
              }}
              onRemove={() => remove(i)}
            />
          ))}
        </div>

        {fieldEdit && (
          <EditReviewActions
            reason={fieldEdit.reason}
            onKeep={handleApprove}
            onRestore={handleReject}
          />
        )}
      </div>
    </div>
  )
}

interface KeywordChipProps {
  value: string
  editable: boolean
  onChange: (value: string, returnFocus: boolean) => void
  onRemove: () => void
}

// A keyword chip. Double-click (or Enter / F2 when focused) edits it in place.
// The input sits in the same grid cell as an invisible copy of its text, so
// the chip keeps its size and grows only as the user types.
function KeywordChip({
  value,
  editable,
  onChange,
  onRemove
}: KeywordChipProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLButtonElement>(null)
  const refocus = useRef(false)
  // Enter or Escape unmounts the input, which can also fire its blur.
  const finished = useRef(false)
  const editing = draft !== null

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    } else if (refocus.current) {
      refocus.current = false
      textRef.current?.focus()
    }
  }, [editing])

  function startEditing() {
    if (!editable) return
    finished.current = false
    setDraft(value)
  }

  function finish(save: boolean, returnFocus: boolean) {
    if (draft === null || finished.current) return
    finished.current = true
    const next = draft.trim()
    setDraft(null)
    if (save && next && next !== value) onChange(next, returnFocus)
    else refocus.current = returnFocus
  }

  return (
    <div
      className={clsx(
        'inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-app-button bg-app-control py-0.5 pl-2.5 pr-1 text-sm',
        // The ring marks edit mode only, so it goes away on Enter or Escape.
        // ring-inset: the list clips anything outside the chip
        // (overflow-hidden), so an outer ring would lose its top and bottom.
        editing && 'ring-1 ring-inset ring-ring'
      )}
    >
      {editing ? (
        <span className="inline-grid min-w-0 max-w-full grid-cols-[minmax(0,auto)]">
          <span
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre"
          >
            {draft || ' '}
          </span>
          <input
            ref={inputRef}
            value={draft}
            size={1}
            aria-label={`Edit ${value}`}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => finish(true, false)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                finish(event.key === 'Enter', true)
              }
            }}
            className="col-start-1 row-start-1 w-full min-w-[1ch] border-0 bg-transparent p-0 text-inherit outline-none"
          />
        </span>
      ) : (
        <button
          ref={textRef}
          type="button"
          data-keyword-text
          onDoubleClick={startEditing}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === 'F2') {
              event.preventDefault()
              startEditing()
            }
          }}
          title={editable ? 'Double-click to edit' : undefined}
          className="block min-w-0 max-w-full truncate text-left focus:outline-none"
        >
          {value}
        </button>
      )}
      <IconButton
        type="button"
        onClick={onRemove}
        className="shrink-0 p-0.5 text-slate-400 hover:text-white"
        aria-label={`Remove ${value}`}
      >
        <CloseIcon />
      </IconButton>
    </div>
  )
}
