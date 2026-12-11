import { ComponentProps, ReactNode } from 'react'
import clsx from 'clsx'
import { twMerge } from 'tailwind-merge'
import { SortableGroup } from '@/components/ui/sortable-list'

interface Props {
  title?: string
  children: ReactNode
  className?: string
  // Makes the SortableItems among the children draggable.
  sortable?: Omit<ComponentProps<typeof SortableGroup>, 'children'>
}

export function FormSection({
  title = '',
  children,
  className,
  sortable
}: Props) {
  return (
    <fieldset className={twMerge(clsx('w-full px-6 pb-8', className))}>
      <h2 className="pb-5 pt-6 text-lg font-semibold tracking-tight">
        {title}
      </h2>
      {sortable ? (
        <SortableGroup {...sortable}>{children}</SortableGroup>
      ) : (
        children
      )}
    </fieldset>
  )
}
