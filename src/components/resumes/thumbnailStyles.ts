import type { TemplateId } from '@/lib/templates/constants'

// Every field holds Tailwind classes, except the two flags. Colors are hex
// values because the paper stays white in both themes, and this app's `white`
// flips with the theme.
export type ThumbnailStyle = {
  page?: string
  /** The line with the name, and the email when `email` is set. */
  nameRow?: string
  name?: string
  /** The first name is thin and the rest is bold. */
  thinFirstName?: boolean
  email?: boolean
  /** Holds the two sections. They stack when this is not set. */
  body?: string
  section?: string
  /** The line with the heading, and the rule, bar or box that decorates it. */
  heading?: string
  headingText?: string
  /** How many lines of text fit in a section. */
  clamp?: string
}

const RULE_UNDER = 'mb-[2px] border-b border-[#18181b]/60'
const RULE_BESIDE =
  'mb-px items-center gap-1.5 after:h-px after:flex-1 after:bg-[#18181b]/60'

const TEMPLATE_1: ThumbnailStyle = {
  page: 'font-serif',
  nameRow: 'justify-center',
  name: 'uppercase tracking-[0.06em]',
  heading: RULE_UNDER,
  headingText: 'uppercase tracking-[0.08em]'
}

// The look of each template on a resume card. A new template needs an entry
// here, copied from its picture in public/templates/previews. TypeScript
// reports a missing one.
export const THUMBNAIL_STYLES: Record<TemplateId, ThumbnailStyle> = {
  1: TEMPLATE_1,
  2: {
    nameRow: 'justify-center',
    name: 'font-bold',
    thinFirstName: true,
    heading: RULE_BESIDE,
    headingText: 'font-bold'
  },
  3: {
    page: 'font-serif',
    nameRow: 'justify-between',
    name: 'font-bold',
    email: true,
    heading: 'mb-[2px] border border-[#8a8a8a] bg-[#ececec] px-1',
    headingText: 'font-sans font-medium'
  },
  4: {
    nameRow: 'justify-center border-b border-[#a1a1aa] pb-[3px]',
    name: 'text-[17px] font-light',
    headingText: 'uppercase'
  },
  5: {
    page: 'font-serif',
    nameRow: 'border-b border-[#71717a] pb-[3px]',
    name: 'font-bold',
    body: 'grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1',
    section: 'contents',
    heading: 'max-w-20 pt-px',
    headingText: 'font-bold uppercase',
    clamp: 'line-clamp-3'
  },
  6: {
    page: 'font-serif',
    nameRow: 'justify-center',
    name: 'font-sans font-semibold uppercase tracking-[0.1em]',
    heading: 'border-t border-[#18181b] pt-px',
    headingText: 'font-sans font-semibold uppercase'
  },
  7: {
    page: 'font-serif',
    nameRow: 'justify-between',
    email: true,
    heading:
      'mb-px items-center gap-1.5 before:h-[3px] before:w-9 before:shrink-0 before:bg-[#18181b]'
  },
  8: {
    page: 'font-serif',
    nameRow: 'justify-center',
    name: 'font-bold',
    heading: RULE_UNDER,
    headingText: 'font-bold'
  },
  9: {
    nameRow: 'justify-end',
    name: 'font-bold',
    heading: 'mb-[2px] border-b-2 border-[#18181b]',
    headingText: 'font-bold uppercase'
  },
  // The next change gives the colored templates their own look.
  10: TEMPLATE_1,
  11: TEMPLATE_1,
  12: TEMPLATE_1,
  13: TEMPLATE_1,
  14: TEMPLATE_1
}
