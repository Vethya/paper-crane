import type { ResumePreview } from '@/lib/resumePreview'

// The top of a page, in the top section of its card: the name, then the text
// that sets this resume apart. It is not a render of the PDF, so it stays cheap
// for a long list. The paper is white in both themes, like the real page:
// bg-[#fff], because this app's `white` is the foreground color and flips with
// the theme.
export function ResumeThumbnail({ preview }: { preview?: ResumePreview }) {
  const sections = preview?.sections.length
    ? preview.sections
    : [undefined, undefined]

  return (
    <div
      aria-hidden="true"
      className="h-[8.625rem] overflow-hidden border-b border-app-border px-[11px] pt-[11px]"
    >
      {/* Taller than the section, so no gap shows below it when it lifts. */}
      <div className="h-[calc(100%+0.5rem)] overflow-hidden rounded-t-app-inner bg-[#fff] px-5 pt-4 font-serif transition-transform [transition-duration:600ms] ease-spring motion-safe:group-hover/card:-translate-y-[7px]">
        <div className="flex flex-col items-center gap-1 pb-1.5">
          {preview?.name ? (
            <p className="max-w-full truncate text-[13px] leading-none text-zinc-800">
              {preview.name}
            </p>
          ) : (
            <span className="h-[5px] w-24 rounded-full bg-zinc-300" />
          )}
          {preview?.contact ? (
            <p className="max-w-full truncate text-[7.5px] leading-none text-zinc-500">
              {preview.contact}
            </p>
          ) : (
            <span className="h-[3px] w-16 rounded-full bg-zinc-200" />
          )}
        </div>
        {sections.map((section, index) => (
          <div key={index} className="pb-1.5">
            {section ? (
              <p className="truncate text-[7.5px] uppercase leading-none tracking-[0.12em] text-zinc-500">
                {section.heading}
              </p>
            ) : (
              <span className="block h-[3px] w-10 rounded-full bg-zinc-300" />
            )}
            <span className="mb-1 mt-0.5 block h-px bg-zinc-200" />
            {section ? (
              <p className="line-clamp-2 text-[9.5px] leading-[1.35] text-zinc-600">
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
