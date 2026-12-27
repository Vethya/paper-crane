import { Skeleton } from '@/components/ui/skeleton'

// Same boxes as a one-line ResumeCard, so the page does not move when the
// resumes load.
function ResumeCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-app-card bg-app-surfaceElevated">
      <div className="h-[8.625rem] border-b border-app-border px-[11px] pt-[11px]">
        <div className="h-full animate-pulse rounded-t-app-inner bg-app-control motion-reduce:animate-none" />
      </div>
      <div className="px-4 pb-[34px] pt-[13px]">
        <Skeleton className="h-[1.375rem] w-2/3 sm:h-5" />
        <Skeleton className="mt-1 h-5 w-1/3" />
      </div>
    </div>
  )
}

export function CardSkeletons({
  label = 'Loading items',
  count = 3,
  preview = false
}: {
  label?: string
  count?: number
  preview?: boolean
}) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4"
    >
      {Array.from({ length: count }, (_, index) =>
        preview ? (
          <ResumeCardSkeleton key={index} />
        ) : (
          <div
            key={index}
            className="h-[7.875rem] rounded-app-card bg-app-surfaceElevated p-[18px]"
          >
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="mt-2 h-4 w-1/2" />
            <Skeleton className="mt-7 h-3 w-1/3" />
          </div>
        )
      )}
      <span className="sr-only">{label}</span>
    </div>
  )
}
