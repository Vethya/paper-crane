'use client'

import { Fragment } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  componentMeta,
  getComponentTitle,
  type ResumeComponent,
  type ResumeComponentContent
} from '@/lib/resumeComponents'
import type { Award, Education, Project, Skill, Work } from '@/types'
import { splitBold } from '@/lib/templates/escape'
import { Button } from '@/components/ui/button'

interface ComponentDetailsDialogProps {
  component: ResumeComponent | null
  mode: 'library' | 'panel'
  onOpenChange: (open: boolean) => void
  onAdd?: (component: ResumeComponent) => void
  onDelete?: (component: ResumeComponent) => void
  onEdit?: (component: ResumeComponent) => void
}

export function ComponentDetailsDialog({
  component,
  mode,
  onOpenChange,
  onAdd,
  onDelete,
  onEdit
}: ComponentDetailsDialogProps) {
  if (!component) return null

  const title = getComponentTitle(component.type, component.content)

  return (
    <Dialog open={!!component} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {componentMeta[component.type].label}
          </DialogDescription>
        </DialogHeader>

        <ComponentReadOnlyFields component={component} />

        <DialogFooter>
          {mode === 'library' && (
            <>
              <Button
                type="button"
                onClick={() => onDelete?.(component)}
                variant="ghost-destructive"
              >
                Delete
              </Button>
              <Button
                type="button"
                onClick={() => onEdit?.(component)}
                variant="secondary"
              >
                Edit
              </Button>
            </>
          )}
          {mode === 'panel' && (
            <Button type="button" onClick={() => onAdd?.(component)}>
              Add
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ComponentReadOnlyFields({
  component
}: {
  component: ResumeComponent
}) {
  const rows = getRows(component.type, component.content)

  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div
          key={row.label}
          className="rounded-app-button bg-app-control px-3.5 py-3"
        >
          <div className="text-[0.8125rem] font-semibold text-white">
            {row.label}
          </div>
          {Array.isArray(row.value) ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {row.value.map((value, index) => (
                <span
                  key={`${value}-${index}`}
                  className="rounded-app-small bg-app-surfaceElevated px-2.5 py-1 text-[0.8125rem] text-white"
                >
                  {row.bold ? <BoldText text={value} /> : value}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-0.5 whitespace-pre-wrap text-sm text-slate-300">
              {row.bold ? <BoldText text={row.value} /> : row.value}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function BoldText({ text }: { text: string }) {
  const parts = splitBold(text)
  if (!parts.some((part) => part.bold)) return text
  return parts.map((part, index) =>
    part.bold ? (
      <strong key={index}>{part.text}</strong>
    ) : (
      <Fragment key={index}>{part.text}</Fragment>
    )
  )
}

type DetailRow = { label: string; value: string | string[]; bold?: boolean }

function row(label: string, value?: string | string[], bold = false) {
  if (Array.isArray(value)) {
    const values = value.filter(Boolean)
    return values.length ? { label, value: values, bold } : null
  }
  return value?.trim() ? { label, value, bold } : null
}

function getRows(
  type: ResumeComponent['type'],
  content: ResumeComponentContent
) {
  if (type === 'education') {
    const item = content as Education
    return [
      row('Institution', item.institution),
      row('Degree', item.studyType),
      row('Major', item.area),
      row('Location', item.location),
      row('Dates', [item.startDate, item.endDate].filter(Boolean).join(' - ')),
      row('GPA', item.score)
    ].filter(Boolean) as DetailRow[]
  }
  if (type === 'work') {
    const item = content as Work
    return [
      row('Company', item.company),
      row('Position', item.position),
      row('Location', item.location),
      row('Dates', [item.startDate, item.endDate].filter(Boolean).join(' - ')),
      row('Responsibilities', item.highlights, true)
    ].filter(Boolean) as DetailRow[]
  }
  if (type === 'skills') {
    const item = content as Skill
    return [row('Skill', item.name), row('Keywords', item.keywords)].filter(
      Boolean
    ) as DetailRow[]
  }
  if (type === 'projects') {
    const item = content as Project
    return [
      row('Project', item.name),
      row('Description', item.description, true),
      row('Tools', item.keywords),
      row('URL', item.url)
    ].filter(Boolean) as DetailRow[]
  }
  const item = content as Award
  return [
    row('Award', item.title),
    row('Awarder', item.awarder),
    row('Date', item.date),
    row('Summary', item.summary, true)
  ].filter(Boolean) as DetailRow[]
}
