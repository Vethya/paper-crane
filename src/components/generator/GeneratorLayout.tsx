import type { ReactNode } from 'react'
import { Logo } from '@/components/core/Logo'
import {
  FormSkeleton,
  PreviewSkeleton,
  Skeleton
} from '@/components/ui/skeleton'

interface GeneratorLayoutProps {
  header: ReactNode
  // One grid item: the menu for this screen size. The other one is hidden.
  nav: ReactNode
  form: ReactNode
  preview: ReactNode
  children?: ReactNode
}

// The editor and its loading state. Below xl (1280px) the parts are stacked.
// From xl up they are columns. Only CSS decides, so the first frame is right.
// Past 1800px the header and columns stop growing and stay centered, so a
// wide screen does not stretch the form fields or blow up the preview page.
export function GeneratorLayout({
  header,
  nav,
  form,
  preview,
  children
}: GeneratorLayoutProps) {
  return (
    <main className="relative flex min-h-screen flex-col bg-app-background text-slate-100 xl:h-screen xl:overflow-hidden">
      <div className="relative z-10 mx-auto flex w-full max-w-[112.5rem] flex-1 flex-col xl:min-h-0">
        {header}
        <div className="flex flex-col gap-2.5 px-2.5 pb-24 xl:grid xl:flex-1 xl:auto-rows-[minmax(0,1fr)] xl:grid-cols-[6.125rem_minmax(0,1fr)_minmax(0,1fr)] xl:overflow-hidden xl:pb-2.5">
          {nav}
          <div className="rounded-app-panel bg-app-surface xl:overflow-hidden">
            {form}
          </div>
          <div className="flex min-h-[70svh] flex-col rounded-app-panel bg-app-surface xl:min-h-0">
            {preview}
          </div>
        </div>
      </div>
      {children}
    </main>
  )
}

// Shown until the address is known. It cannot use the real header, which
// reads the address.
export function GeneratorSkeleton() {
  return (
    <GeneratorLayout
      header={
        <div className="flex h-[3.75rem] shrink-0 items-center px-2.5 sm:h-[3.375rem] sm:px-[1.1875rem]">
          <Logo scale={0.875} className="max-sm:hidden" />
        </div>
      }
      nav={
        <div className="flex shrink-0 gap-0.5 overflow-hidden rounded-app-panel bg-app-surface p-[7px] xl:min-h-0 xl:flex-col">
          {Array.from({ length: 7 }, (_, index) => (
            <div
              key={index}
              className="flex h-16 w-[4.75rem] shrink-0 flex-col items-center justify-center gap-1.5 xl:h-[3.5625rem] xl:w-full"
            >
              <Skeleton className="size-5 rounded-app-small" />
              <Skeleton className="h-3 w-11" />
            </div>
          ))}
        </div>
      }
      form={<FormSkeleton />}
      preview={
        <div className="flex flex-1 overflow-hidden rounded-app-panel">
          <PreviewSkeleton />
        </div>
      }
    />
  )
}
