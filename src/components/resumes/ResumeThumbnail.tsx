import clsx from 'clsx'
import type { ResumePreview } from '@/lib/resumePreview'

// Placeholder line widths, varied so the page reads like text.
const LINES = ['w-[92%]', 'w-[78%]', 'w-[85%]', 'w-[64%]', 'w-[88%]']

// A tiny mock of the resume's first page: the real name and section
// headings, with grey bars for the text. It is not a render of the PDF, so
// it stays cheap for a long list. The paper is white in both themes, like
// the real page: bg-[#fff], because this app's `white` is the foreground
// color and flips with the theme.
export function ResumeThumbnail({ preview }: { preview?: ResumePreview }) {
  const sections = preview?.sections.length
    ? preview.sections.slice(0, 4)
    : [undefined, undefined]

  return (
    <div
      aria-hidden="true"
      className="relative h-28 overflow-hidden rounded-app-button border border-app-border px-6 pt-3"
    >
      <div className="min-h-[100px] rounded-t-[3px] bg-[#fff] px-4 pt-3 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1">
        <div className="flex flex-col items-center gap-1 pb-2">
          {preview?.name ? (
            <p className="max-w-full truncate text-[10px] font-semibold leading-none text-zinc-900">
              {preview.name}
            </p>
          ) : (
            <span className="h-[5px] w-24 rounded-full bg-zinc-300" />
          )}
          {preview?.contact ? (
            <p className="max-w-full truncate text-[6px] leading-none text-zinc-500">
              {preview.contact}
            </p>
          ) : (
            <span className="h-[3px] w-16 rounded-full bg-zinc-200" />
          )}
        </div>
        {sections.map((heading, index) => (
          <div key={index} className="pb-2">
            {heading ? (
              <p className="truncate text-[5.5px] font-semibold uppercase leading-none tracking-[0.12em] text-zinc-700">
                {heading}
              </p>
            ) : (
              <span className="block h-[3px] w-10 rounded-full bg-zinc-300" />
            )}
            <span className="mb-1 mt-0.5 block h-px bg-zinc-200" />
            {[0, 1].map((line) => (
              <span
                key={line}
                className={clsx(
                  'mt-[3px] block h-[3px] rounded-full bg-zinc-200',
                  LINES[(index * 2 + line) % LINES.length]
                )}
              />
            ))}
          </div>
        ))}
      </div>
      {/* The page runs past the frame; fade it out instead of cutting it. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-app-surface to-transparent transition-colors group-hover:from-app-surfaceElevated" />
    </div>
  )
}
