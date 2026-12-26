'use client'

import { useId } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import type { FieldPath, Path } from 'react-hook-form'
import { agentPendingEditsAtom, type FieldEdit } from '../../atoms/agentEdits'
import { formSetValueAtom } from '../../atoms/formData'
import { useAdvanceFocusedEdit } from '../../hooks/useAdvanceFocusedEdit'
import { Input, Textarea } from './Input'
import { Label } from '../ui/label'
import { BoldHint } from './BoldHint'
import { EditReviewActions } from './EditReviewActions'
import type { FormValues } from '../../types'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'

interface Props {
  name: FieldPath<FormValues>
  label: string
  placeholder?: string
  type?: string
  disabled?: boolean
  autoComplete?: string
  className?: string
  multiline?: boolean
  textareaRows?: number
  invalid?: boolean
  boldShortcut?: boolean
}

export function LabeledInput({
  label,
  className,
  multiline = false,
  textareaRows,
  invalid = false,
  type,
  boldShortcut = false,
  ...inputProps
}: Props) {
  const id = useId()
  const [pendingEdits, setPendingEdits] = useAtom(agentPendingEditsAtom)
  const formSetValue = useAtomValue(formSetValueAtom)
  const advanceFocusedEdit = useAdvanceFocusedEdit()

  const fieldEdit = pendingEdits.find(
    (e): e is FieldEdit =>
      e.type === 'set' &&
      e.fieldPath === inputProps.name &&
      e.status === 'pending'
  )

  const handleApprove = () => {
    if (!fieldEdit) return
    advanceFocusedEdit(fieldEdit.id)
    setPendingEdits((prev) =>
      prev.map((e) =>
        e.id === fieldEdit.id ? { ...e, status: 'approved' } : e
      )
    )
  }

  const handleReject = () => {
    if (!fieldEdit || !formSetValue) return
    advanceFocusedEdit(fieldEdit.id)
    formSetValue(
      fieldEdit.fieldPath as Path<FormValues>,
      (fieldEdit.originalValue ?? '') as string,
      {
        shouldDirty: true,
        shouldValidate: true
      }
    )
    setPendingEdits((prev) =>
      prev.map((e) =>
        e.id === fieldEdit.id ? { ...e, status: 'rejected' } : e
      )
    )
  }

  return (
    <div
      className={twMerge(
        clsx('mb-4 flex flex-col text-white last:mb-0', className)
      )}
      data-field-path={inputProps.name}
    >
      <Label htmlFor={id} className="mb-1.5">
        {label}
      </Label>

      <div
        className={clsx(
          'rounded-app-button transition-shadow',
          invalid && 'ring-2 ring-red-400',
          fieldEdit && 'review-field-highlight'
        )}
      >
        {multiline ? (
          <Textarea
            {...inputProps}
            id={id}
            rows={textareaRows}
            boldShortcut={boldShortcut}
          />
        ) : (
          <Input {...inputProps} id={id} type={type} />
        )}
      </div>

      {multiline && boldShortcut && <BoldHint />}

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
