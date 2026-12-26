'use client'

import { useFieldArray } from 'react-hook-form'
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

export default function Highlights({
  name,
  label,
  placeholder,
  className
}: HighlightsProps) {
  const { fields, append, move, remove } = useFieldArray({ name })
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
        ids={fields.map((field) => field.id)}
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
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => append('', { focusName: `${name}.${fields.length}` })}
      >
        <PlusIcon weight="bold" />
        Add highlight
      </Button>
      <BoldHint />
    </div>
  )
}
