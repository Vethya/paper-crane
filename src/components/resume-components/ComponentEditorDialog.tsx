'use client'

import { useEffect, useMemo, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { ComponentItemFields } from './ComponentItemFields'
import {
  componentMeta,
  getEmptyComponentContent,
  getRequiredValue,
  type ResumeComponent,
  type ResumeComponentContent,
  type ResumeComponentType
} from '@/lib/resumeComponents'
import type { FormValues } from '@/types'
import { LoadingLabel } from '@/components/ui/loading-label'
import { toast } from '@/components/ui/sonner'
import { errorMessage } from '@/lib/errorMessage'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface ComponentEditorDialogProps {
  component?: ResumeComponent | null
  open: boolean
  type: ResumeComponentType
  onOpenChange: (open: boolean) => void
  onSave: (content: ResumeComponentContent) => Promise<void>
}

export function ComponentEditorDialog({
  component,
  open,
  type,
  onOpenChange,
  onSave
}: ComponentEditorDialogProps) {
  const [saving, setSaving] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<string | null>(null)
  const defaultValues = useMemo(
    () => createFormValues(type, component),
    [component, type]
  )
  const form = useForm<FormValues>({ defaultValues })
  const { isDirty } = form.formState // Tracked only when read in a render.
  const isEditing = !!component

  useEffect(() => {
    if (open) {
      form.reset(createFormValues(type, component))
      setError(null)
      setInvalidField(null)
    }
  }, [component, form, open, type])

  async function handleSubmit(values: FormValues) {
    const content = (values[type]?.[0] ??
      getEmptyComponentContent(type)) as ResumeComponentContent
    if (!getRequiredValue(type, content as Record<string, unknown>)) {
      setError(
        `${componentMeta[type].label} requires ${componentMeta[type].requiredFieldLabel}`
      )
      setInvalidField(componentMeta[type].requiredField)
      return
    }

    setSaving(true)
    setError(null)
    setInvalidField(null)
    try {
      await onSave(content)
      onOpenChange(false)
    } catch (err) {
      toast.error(errorMessage(err, 'Unable to save component.'))
    } finally {
      setSaving(false)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (saving) return
    if (!nextOpen && isDirty) setDiscardOpen(true)
    else onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        onInteractOutside={(event) => event.preventDefault()}
        className="max-h-[88vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {isEditing
              ? `Edit ${componentMeta[type].label}`
              : componentMeta[type].newLabel}
          </DialogTitle>
          <DialogDescription>
            Saved components are copied into resumes when you add them.
          </DialogDescription>
        </DialogHeader>

        <FormProvider {...form}>
          <form
            id="component-editor-form"
            className="space-y-0"
            onSubmit={form.handleSubmit(handleSubmit)}
          >
            <ComponentItemFields
              type={type}
              index={0}
              invalidFieldName={invalidField}
            />
            {error && (
              <p className="!mt-4 rounded-app-button border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            )}
          </form>
        </FormProvider>

        <DialogFooter>
          <Button
            type="button"
            disabled={saving}
            onClick={() => handleOpenChange(false)}
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="component-editor-form"
            disabled={saving}
            aria-busy={saving}
          >
            <LoadingLabel loading={saving}>Save</LoadingLabel>
          </Button>
        </DialogFooter>
        <ConfirmDialog
          open={discardOpen}
          onOpenChange={setDiscardOpen}
          title="Discard your changes?"
          description="What you typed here will be lost."
          confirmLabel="Discard"
          onConfirm={() => {
            setDiscardOpen(false)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function createFormValues(
  type: ResumeComponentType,
  component?: ResumeComponent | null
): FormValues {
  return {
    headings: {},
    sections: ['profile', 'education', 'work', 'skills', 'projects', 'awards'],
    selectedTemplate: 1,
    [type]: [component?.content ?? getEmptyComponentContent(type)]
  } as FormValues
}
