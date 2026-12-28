import type { TemplateId } from '@/lib/templates/constants'

// Every field holds Tailwind classes, except the flags. Colors are hex
// values because the paper stays white in both themes, and this app's `white`
// flips with the theme.
export type ThumbnailStyle = {
  page?: string
  /** The full-width area around the name. */
  header?: string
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
  /** Puts the skills in a colored column. It comes first, or last with
   * `order-last`. Its heading classes are added to the ones above. */
  side?: Pick<ThumbnailStyle, 'heading' | 'headingText' | 'clamp'> & {
    page: string
    hasName?: boolean
  }
}

const RULE_UNDER = 'mb-[2px] border-b border-[#18181b]/60'
const RULE_BESIDE =
  'mb-px items-center gap-1.5 after:h-px after:flex-1 after:bg-[#18181b]/60'

// The look of each template on a resume card. A new template needs an entry
// here, copied from its picture in public/templates/previews. TypeScript
// reports a missing one.
export const THUMBNAIL_STYLES: Record<TemplateId, ThumbnailStyle> = {
  1: {
    page: 'font-serif',
    nameRow: 'justify-center',
    name: 'uppercase tracking-[0.06em]',
    heading: RULE_UNDER,
    headingText: 'uppercase tracking-[0.08em]'
  },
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
  10: {
    name: 'font-bold',
    headingText: 'font-bold',
    clamp: 'line-clamp-5',
    side: { page: 'bg-[#f1eae2]', clamp: 'line-clamp-6' }
  },
  11: {
    name: 'font-bold',
    heading: RULE_UNDER,
    headingText: 'font-semibold uppercase tracking-[0.08em] text-[#1f2a44]',
    clamp: 'line-clamp-6',
    side: {
      page: 'bg-[#1f2a44] text-[#fff]',
      hasName: true,
      heading: 'border-[#fff]/60',
      headingText: 'text-[#fff]',
      clamp: 'line-clamp-5'
    }
  },
  12: {
    header: 'mb-[5px] bg-[#0f766e] py-1.5',
    name: 'font-bold text-[#fff]',
    heading:
      'mb-px items-center gap-1.5 after:h-px after:flex-1 after:bg-[#0f766e]/60',
    headingText:
      'rounded-[2px] bg-[#0f766e] px-1 font-bold uppercase tracking-[0.04em] text-[#fff]'
  },
  13: {
    nameRow: 'border-b border-[#7a1f3d] pb-[3px]',
    name: 'font-bold text-[#7a1f3d]',
    heading:
      'mb-px items-center gap-1 before:size-[5px] before:shrink-0 before:bg-[#7a1f3d]',
    headingText: 'font-bold text-[#7a1f3d]',
    clamp: 'line-clamp-5',
    side: { page: 'order-last bg-[#f8e8ec]', clamp: 'line-clamp-6' }
  },
  14: {
    nameRow: 'justify-center border-b border-[#94a3b8] pb-[3px]',
    name: 'font-bold text-[#334155]',
    body: 'grid grid-cols-2 gap-3.5',
    heading: 'mb-[2px] flex-col after:h-[1.5px] after:w-5 after:bg-[#e08a1e]',
    headingText: 'font-bold uppercase text-[#334155]',
    clamp: 'line-clamp-5'
  }
}
