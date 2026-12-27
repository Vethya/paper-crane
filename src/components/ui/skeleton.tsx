import { cn } from '@/lib/utils'

// Inline skeletons render a span so they can sit inside buttons.
export function Skeleton({
  className,
  inline = false
}: {
  className?: string
  inline?: boolean
}) {
  const Tag = inline ? 'span' : 'div'
  return (
    <Tag
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-app-button bg-app-control motion-reduce:animate-none',
        className
      )}
    />
  )
}

export function FormSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading resume"
      aria-busy="true"
      className="space-y-4 px-[1.375rem] py-6"
    >
      <Skeleton className="h-7 w-36" />
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-11 w-full sm:h-[2.375rem]" />
        </div>
      ))}
      <span className="sr-only">Loading resume</span>
    </div>
  )
}

export function PreviewSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading preview"
      aria-busy="true"
      className="flex w-full justify-center bg-app-control px-6 pt-[4.125rem] dark:bg-app-surface"
    >
      <Skeleton className="aspect-[8.5/11] w-full self-start rounded-app-small bg-app-surface dark:bg-app-control" />
      <span className="sr-only">Loading preview</span>
    </div>
  )
}
