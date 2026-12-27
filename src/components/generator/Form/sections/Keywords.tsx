'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { useAtom } from 'jotai'
import { CloseIcon } from '@/components/ui/icons'
import { EditReviewActions } from '../../../core/EditReviewActions'
import { Label } from '../../../ui/label'
import {
  agentPendingEditsAtom,
  type FieldEdit
} from '../../../../atoms/agentEdits'
import { useAdvanceFocusedEdit } from '../../../../hooks/useAdvanceFocusedEdit'
import { cn } from '@/lib/utils'

interface KeywordProps {
  label: string
  name: `${'skills' | 'projects'}.${number}.keywords`
  placeholder: string
  className?: string
}

// Runs something at once, or after the click in progress. A blur comes with the
// press, and a layout that changes before the release loses the click.
function useAfterClick() {
  const pressed = useRef(false)

  useEffect(() => {
    const track = (event: MouseEvent) => {
      pressed.current = event.type === 'mousedown'
    }
    document.addEventListener('mousedown', track, true)
    document.addEventListener('mouseup', track, true)
    return () => {
      document.removeEventListener('mousedown', track, true)
      document.removeEventListener('mouseup', track, true)
    }
  }, [])

  return (run: () => void) => {
    if (!pressed.current) return run()
    const finish = new AbortController()
    const runOnce = () => {
      if (finish.signal.aborted) return
      finish.abort()
      run()
    }
    // Before the clicked button's own handler, which may save the form.
    const options = { capture: true, signal: finish.signal }
    document.addEventListener('click', runOnce, options)
    // A press released elsewhere has no click.
    document.addEventListener('mouseup', () => setTimeout(runOnce), options)
  }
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
  const [draft, setDraft] = useState('')
  const inputId = useId()
  const appliedEditId = useRef<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const afterClick = useAfterClick()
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

  function addDraft() {
    const value = draft.trim()
    if (value) append(value, { shouldFocus: false })
    setDraft('')
  }

  return (
    <div className={cn('min-w-0', className)} data-field-path={name}>
      <Label htmlFor={inputId} className="mb-1.5">
        {label}
      </Label>
      <div
        ref={listRef}
        className={cn(
          'flex flex-wrap gap-[7px] rounded-app-button bg-app-control p-2 transition-shadow duration-200 focus-within:ring-2 focus-within:ring-ring',
          fieldEdit && 'review-field-highlight'
        )}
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
        <input
          id={inputId}
          value={draft}
          placeholder={fields.length ? 'Add keyword' : placeholder}
          enterKeyHint="done"
          onChange={(event) => setDraft(event.target.value)}
          // Leaving the field keeps what was typed.
          onBlur={(event) => {
            // Still focused when it is the window that lost the focus.
            if (document.activeElement !== event.target) afterClick(addDraft)
          }}
          onKeyDown={(event) => {
            // Enter also confirms a word in some languages' keyboards.
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            addDraft()
          }}
          className="h-8 min-w-[5.5rem] flex-1 bg-transparent px-[7px] text-base text-white placeholder:text-slate-400 focus:outline-none sm:h-[1.6875rem] sm:text-sm"
        />
      </div>
      {fieldEdit && (
        <EditReviewActions
          reason={fieldEdit.reason}
          onKeep={handleApprove}
          onRestore={handleReject}
        />
      )}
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
      className={cn(
        'inline-flex h-8 min-w-0 max-w-full items-center gap-[5px] rounded-full bg-white pl-[11px] pr-[7px] text-sm font-semibold text-app-background transition-none duration-200 ease-smooth animate-in zoom-in-95 motion-reduce:animate-none sm:h-[1.6875rem] sm:text-[0.8125rem]',
        // Marks edit mode only, so it goes away on Enter or Escape.
        editing && 'bg-app-surface text-white ring-1 ring-inset ring-ring'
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
          className="block min-w-0 max-w-full truncate rounded-app-small text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1"
        >
          {value}
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="grid size-4 shrink-0 place-items-center rounded-full opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2"
        aria-label={`Remove ${value}`}
      >
        <CloseIcon size={13} weight="bold" />
      </button>
    </div>
  )
}
