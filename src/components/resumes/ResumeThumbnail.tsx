import type { ResumePreview } from '@/lib/resumePreview'

// The top of a page, in the top section of its card: the name, then the text
// that sets this resume apart. It is not a render of the PDF, so it stays cheap
// for a long list. The paper is white in both themes, like the real page:
// bg-[#fff], because this app's `white` is the foreground color and flips with
// the theme. The negative margins cancel the card's p-4, so the section's line
// reaches the card's edges.
export function ResumeThumbnail({ preview }: { preview?: ResumePreview }) {
  const sections = preview?.sections.length
    ? preview.sections
    : [undefined, undefined]

  return (
    <div
      aria-hidden="true"
      className="-mx-4 -mt-4 mb-1 h-36 shrink-0 overflow-hidden border-b border-app-border px-4 pt-4"
    >
      {/* Taller than the section, so no gap shows below it when it lifts. */}
      <div className="h-[calc(100%+0.5rem)] overflow-hidden rounded-t-md border border-app-border bg-[#fff] px-5 pt-3 font-serif shadow-[0_2px_12px_-4px_rgba(0,0,0,0.3)] transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1.5">
        <div className="flex flex-col items-center gap-1 pb-1.5">
          {preview?.name ? (
            <p className="max-w-full truncate text-[10px] font-medium leading-none text-zinc-800">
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
        {sections.map((section, index) => (
          <div key={index} className="pb-1.5">
            {section ? (
              <p className="truncate text-[6px] uppercase leading-none tracking-[0.12em] text-zinc-500">
                {section.heading}
              </p>
            ) : (
              <span className="block h-[3px] w-10 rounded-full bg-zinc-300" />
            )}
            <span className="mb-1 mt-0.5 block h-px bg-zinc-200" />
            {section ? (
              <p className="line-clamp-2 text-[9px] leading-[1.3] text-zinc-600">
                {section.text}
              </p>
            ) : (
              <>
                <span className="mt-1.5 block h-[3px] w-[92%] rounded-full bg-zinc-200" />
                <span className="my-1.5 block h-[3px] w-[78%] rounded-full bg-zinc-200" />
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
