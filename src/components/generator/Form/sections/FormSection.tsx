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
    <fieldset
      className={twMerge(
        clsx('w-full min-w-0 px-4 pb-[5.5rem] pt-6 sm:px-[1.375rem]', className)
      )}
    >
      <h2 className="mb-[1.1875rem] text-2xl font-bold tracking-tight sm:text-xl">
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
