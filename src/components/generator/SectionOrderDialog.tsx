'use client'

import { useCallback, useRef } from 'react'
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
      className="flex size-10 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-app-controlHover hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30 sm:size-[1.875rem]"
    >
      <Icon size={14} aria-hidden="true" />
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
  const opener = useRef<Element | null>(null)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-xs"
        onOpenAutoFocus={() => (opener.current = document.activeElement)}
        onCloseAutoFocus={() => (opener.current as HTMLElement)?.focus()}
      >
        <DialogHeader>
          <DialogTitle>Section order</DialogTitle>
          <DialogDescription>
            Profile always stays at the top.
          </DialogDescription>
        </DialogHeader>
        <SortableList
          as="ol"
          ids={sections}
          disabled={!canReorder}
          onMove={(from, to) => move(sections[from], to > from ? to + 1 : to)}
          className="flex flex-col gap-1.5"
          itemClassName="flex h-[3.25rem] items-center gap-1.5 rounded-app-button bg-app-control px-1.5 text-sm font-semibold text-white data-[dragging]:z-10 data-[dragging]:bg-app-controlHover sm:h-[2.875rem]"
        >
          {(id, index) => {
            const section = id as SectionId
            const label = SECTION_LABELS[section]
            return (
              <>
                <SortableHandle label={`Drag ${label} to reorder`} />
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
