// Shared pieces of the colored templates (10 to 14). Values reaching these
// helpers are already escaped by sanitizeFormValues, except URLs.
import type { FormValues } from '../../types'
import { esc, escUrl } from './escape'
import { PHOTO_FILE } from './photo'

export type SectionId = FormValues['sections'][number]

// Fonts and the icon font every colored template can load from fonts/
export const STYLED_FONTS = [
  '/templates/styled/fonts/KumbhSans-Light.ttf',
  '/templates/styled/fonts/KumbhSans-Regular.ttf',
  '/templates/styled/fonts/KumbhSans-Bold.ttf',
  '/templates/styled/fonts/PublicSans-Regular.ttf',
  '/templates/styled/fonts/PublicSans-Italic.ttf',
  '/templates/styled/fonts/PublicSans-SemiBold.ttf',
  '/templates/styled/fonts/PublicSans-Bold.ttf',
  '/templates/template2/fonts/FontAwesome.otf'
]

// The bundles fontspec, TikZ and hyperref pull in under XeLaTeX
export const STYLED_BUNDLES = [
  'tex-latex-misc',
  'graphics',
  'xcolor',
  'utils',
  'typography',
  'hyperref',
  'tex-generic',
  'pgf-tikz'
]

export const STYLED_PACKAGES = ['enumitem', 'paracol']

// FontAwesome 4 glyphs the templates use, defined without fontawesome.sty
export const ICONS_PREAMBLE = String.raw`
\newfontfamily\FA{FontAwesome}[Path=fonts/,Extension=.otf]
\newcommand\iconPhone{{\FA\symbol{"F10B}}}
\newcommand\iconEmail{{\FA\symbol{"F0E0}}}
\newcommand\iconLinkedin{{\FA\symbol{"F08C}}}
\newcommand\iconGithub{{\FA\symbol{"F09B}}}
\newcommand\iconGlobe{{\FA\symbol{"F0AC}}}
\newcommand\iconAddress{{\FA\symbol{"F041}}}
`

// \photo{diameter}{ring width}{ring color}: photo.jpg cropped to a circle.
// The ring is drawn inside the diameter.
export const PHOTO_PREAMBLE = String.raw`
\newcommand\photo[3]{%
  \begin{tikzpicture}[baseline=(current bounding box.center)]
    \fill[#3] (0,0) circle ({#1/2});
    \clip (0,0) circle ({#1/2-#2});
    \node[inner sep=0pt] {\includegraphics[width=\dimexpr#1-#2-#2\relax]{${PHOTO_FILE}}};
  \end{tikzpicture}}
`

export function dateRange(start?: string, end?: string, separator = ' - ') {
  if (start && end) return `${start}${separator}${end}`
  if (start) return `${start}${separator}Present`
  return end ?? ''
}

export function joinParts(parts: (string | undefined)[], separator = ' · ') {
  return parts.filter(Boolean).join(separator)
}

export function degree(studyType?: string, area?: string) {
  if (studyType && area) return `${studyType} in ${area}`
  return studyType || area || ''
}

export type WebsiteKind = 'linkedin' | 'github' | 'website'

export function websiteKind(url: string): WebsiteKind {
  if (/linkedin\.com/i.test(url)) return 'linkedin'
  if (/github\.com/i.test(url)) return 'github'
  return 'website'
}

// The URL shown without its scheme, www. or trailing slash, escaped
export function displayUrl(url: string) {
  return esc(
    url
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
      .replace(/^www\./i, '')
      .replace(/\/+$/, '')
  )
}

// A clickable link, adding https:// when the user left out the scheme
export function link(url: string, text?: string) {
  const target = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`
  return `\\href{${escUrl(target)}}{${text ?? displayUrl(url)}}`
}

// Splits the user's section order into the sidebar and the main column,
// keeping the order within each column.
export function splitColumns(
  sections: SectionId[],
  sidebar: readonly SectionId[]
): [SectionId[], SectionId[]] {
  const side = sections.filter((section) => sidebar.includes(section))
  const main = sections.filter((section) => !sidebar.includes(section))
  return [side, main]
}

export type SectionRenderers = {
  [K in SectionId]?: (values: FormValues) => string
}

// Renders sections in order, skipping empty ones, with `gap` between them
export function renderSections(
  sections: SectionId[],
  renderers: SectionRenderers,
  values: FormValues,
  gap: string
) {
  return sections
    .map((section) => renderers[section]?.(values) ?? '')
    .filter((latex) => latex.trim())
    .join(`\n${gap}\n`)
}

export type ContactItem = { icon: string; text: string }

// The contact details in display order, each with its icon macro. Websites
// show without their scheme, except a LinkedIn profile, which shows the
// person's name when there is one.
export function contactItems(values: FormValues): ContactItem[] {
  const { name, email, phone, location, website } = values.basics ?? {}
  const items: (ContactItem | undefined)[] = [
    phone ? { icon: '\\iconPhone', text: phone } : undefined,
    email ? { icon: '\\iconEmail', text: email } : undefined,
    website
      ? {
          icon: WEBSITE_ICON[websiteKind(website)],
          text: link(
            website,
            websiteKind(website) === 'linkedin' && name ? name : undefined
          )
        }
      : undefined,
    location?.address
      ? { icon: '\\iconAddress', text: location.address }
      : undefined
  ]
  return items.filter((item): item is ContactItem => Boolean(item))
}

const WEBSITE_ICON: Record<WebsiteKind, string> = {
  linkedin: '\\iconLinkedin',
  github: '\\iconGithub',
  website: '\\iconGlobe'
}

// A bulleted list in the template's own `bullets` list, or nothing
export function bulletList(items: string[]) {
  const filled = items.filter(Boolean)
  if (!filled.length) return ''
  return [
    '\\begin{bullets}',
    ...filled.map((item) => `\\item ${item}`),
    '\\end{bullets}'
  ].join('\n')
}
