'use client'

import { useCallback } from 'react'
import { useAtomValue } from 'jotai'
import { ArrowDownIcon, ArrowUpIcon } from '@/components/ui/icons'
import { formDataAtom, formSetValueAtom } from '@/atoms/formData'
import {
  movableSections,
  moveSection,
  SECTION_LABELS,
  type SectionId
} from '@/lib/sectionOrder'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { SortableHandle, SortableList } from '@/components/ui/sortable-list'

// Writes through the form's setValue, so autosave and auto-render see it.
export function useSectionOrder() {
  const formData = useAtomValue(formDataAtom)
  const order = formData?.sections
  const setValue = useAtomValue(formSetValueAtom)
  const move = useCallback(
    (section: SectionId, toIndex: number) =>
      setValue?.('sections', moveSection(order, section, toIndex), {
        shouldDirty: true
      }),
    [order, setValue]
  )
  return {
    sections: movableSections(order),
    move,
    // A resume may have no saved order; moveSection falls back to the default.
    canReorder: !!formData && !!setValue
  }
}

interface MoveButtonProps {
  direction: 'up' | 'down'
  label: string
  disabled: boolean
  onClick: () => void
}

export function MoveButton({
  direction,
  label,
  disabled,
  onClick
}: MoveButtonProps) {
  const Icon = direction === 'up' ? ArrowUpIcon : ArrowDownIcon
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={`Move ${label} ${direction}`}
      className="flex h-6 w-6 items-center justify-center rounded-app-button text-slate-400 transition hover:bg-app-control hover:text-white disabled:pointer-events-none disabled:opacity-30"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  )
}

interface SectionOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SectionOrderDialog({
  open,
  onOpenChange
}: SectionOrderDialogProps) {
  const { sections, move, canReorder } = useSectionOrder()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs border border-app-border bg-app-surface text-slate-100">
        <DialogHeader>
          <DialogTitle className="text-sm text-white">
            Section order
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Profile always stays at the top.
          </DialogDescription>
        </DialogHeader>
        <SortableList
          as="ol"
          ids={sections}
          disabled={!canReorder}
          onMove={(from, to) => move(sections[from], to > from ? to + 1 : to)}
          className="flex flex-col gap-1"
          itemClassName="flex items-center gap-1 rounded-app-card border border-app-border bg-app-surface py-1.5 pl-1 pr-3 text-sm text-slate-200"
        >
          {(id, index) => {
            const section = id as SectionId
            const label = SECTION_LABELS[section]
            return (
              <>
                <SortableHandle
                  label={`Drag ${label} to reorder`}
                  className="h-7 w-6"
                />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="flex gap-0.5">
                  <MoveButton
                    direction="up"
                    label={label}
                    disabled={!canReorder || index === 0}
                    onClick={() => move(section, index - 1)}
                  />
                  <MoveButton
                    direction="down"
                    label={label}
                    disabled={!canReorder || index === sections.length - 1}
                    onClick={() => move(section, index + 2)}
                  />
                </span>
              </>
            )
          }}
        </SortableList>
      </DialogContent>
    </Dialog>
  )
}
