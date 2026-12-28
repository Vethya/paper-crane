import type { ResumePreview } from '@/lib/resumePreview'
import { TEMPLATE1 } from '@/lib/templates/constants'
import { cn } from '@/lib/utils'
import { THUMBNAIL_STYLES, type ThumbnailStyle } from './thumbnailStyles'

type SectionContent = { heading: string; text?: string }

function Name({
  preview,
  style
}: {
  preview?: ResumePreview
  style: ThumbnailStyle
}) {
  const name = preview?.name ?? 'Your name'
  const [first, ...rest] = name.split(' ')
  // The contact line is "email · address". There is only room for one.
  const email = style.email && preview?.contact?.split(' · ')[0]

  return (
    <div className={cn('flex items-baseline gap-2', style.nameRow)}>
      <p
        className={cn(
          'truncate text-[14px] leading-[17px]',
          email && 'max-w-[62%] shrink-0',
          style.name
        )}
      >
        {style.thinFirstName && rest.length > 0 ? (
          <>
            <span className="font-light">{first}</span> {rest.join(' ')}
          </>
        ) : (
          name
        )}
      </p>
      {email && (
        <p className="truncate text-[9px] italic leading-none">{email}</p>
      )}
    </div>
  )
}

function Section({
  section,
  style
}: {
  section: SectionContent
  style: ThumbnailStyle
}) {
  return (
    <div className={cn('min-w-0', style.section)}>
      <div className={cn('flex', style.heading)}>
        <span
          className={cn(
            'truncate text-[9px] leading-[11px]',
            style.headingText
          )}
        >
          {section.heading}
        </span>
      </div>
      {section.text ? (
        <p
          className={cn(
            'line-clamp-2 text-[11px] leading-[14px] [overflow-wrap:anywhere]',
            style.clamp
          )}
        >
          {/* Keeps each dot with the item before it, so no line starts with one. */}
          {section.text.replaceAll(' · ', '\u00a0· ')}
        </p>
      ) : (
        <div className="pt-1.5 opacity-20">
          <span className="block h-[3px] w-[92%] rounded-full bg-current" />
          <span className="mt-1.5 block h-[3px] w-[70%] rounded-full bg-current" />
        </div>
      )}
    </div>
  )
}

// The top of a page, in the top section of its card: the name, then the text
// that sets this resume apart, in the look of the resume's template. It is not
// a render of the PDF, so it stays cheap for a long list.
export function ResumeThumbnail({ preview }: { preview?: ResumePreview }) {
  const style = THUMBNAIL_STYLES[preview?.template ?? TEMPLATE1]
  const sections = preview?.sections ?? []
  const skills: SectionContent = sections.find(({ id }) => id === 'skills') ?? {
    heading: 'Skills'
  }
  // Job titles stand in when there are no projects.
  const main: SectionContent = sections.find(({ id }) => id !== 'skills') ?? {
    heading: 'Projects'
  }

  return (
    <div
      aria-hidden="true"
      className="h-[8.625rem] overflow-hidden border-b border-app-border px-[11px] pt-[11px]"
    >
      {/* Taller than the section, so no gap shows below it when it lifts. */}
      <div
        className={cn(
          'h-[calc(100%+0.5rem)] overflow-hidden rounded-t-app-inner bg-[#fff] text-[#27272a] transition-transform [transition-duration:600ms] ease-spring motion-safe:group-hover/card:-translate-y-[7px]',
          style.page
        )}
      >
        <div className="px-4 pb-1 pt-2">
          <Name preview={preview} style={style} />
        </div>
        <div className={cn('px-4', style.body ?? 'flex flex-col gap-1')}>
          <Section section={main} style={style} />
          <Section section={skills} style={style} />
        </div>
      </div>
    </div>
  )
}
