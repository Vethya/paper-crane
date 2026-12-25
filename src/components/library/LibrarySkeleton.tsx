import { Logo } from '@/components/core/Logo'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// Same boxes as a one-line ResumeCard, so the page does not move when the
// resumes load.
function ResumeCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-app-card border border-app-border bg-app-surface">
      <div className="h-36 border-b border-app-border px-4 pt-4">
        <div className="h-full animate-pulse rounded-t-md bg-app-control motion-reduce:animate-none" />
      </div>
      <div className="p-4">
        <div className="flex h-7 items-center">
          <Skeleton className="h-5 w-2/3" />
        </div>
        <div className="mt-0.5 flex h-4 items-center">
          <Skeleton className="h-3 w-1/3" />
        </div>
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
      className={cn(
        'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        preview ? 'gap-3' : 'gap-4'
      )}
    >
      {Array.from({ length: count }, (_, index) =>
        preview ? (
          <ResumeCardSkeleton key={index} />
        ) : (
          <div
            key={index}
            className="space-y-4 rounded-app-card border border-app-border bg-app-surface p-4"
          >
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        )
      )}
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function LibrarySkeleton({
  title,
  preview
}: {
  title: string
  preview?: boolean
}) {
  return (
    <div className="min-h-screen bg-app-background text-slate-100">
      <div className="flex h-14 items-center border-b border-app-border px-3 sm:px-6">
        <Logo />
      </div>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
        <CardSkeletons
          label={`Loading ${title.toLowerCase()}`}
          preview={preview}
        />
      </main>
    </div>
  )
}
