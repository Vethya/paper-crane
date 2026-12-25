// Shared pieces of the colored templates (10 to 14). Values reaching these
// helpers are already escaped by sanitizeFormValues, except URLs.
import type { FormValues } from '../../types'
import { esc, escUrl } from './escape'
import { PHOTO_FILE } from './photo'

export type SectionId = FormValues['sections'][number]

const ICON_FONT = '/templates/template2/fonts/FontAwesome.otf'

// Fonts and the icon font templates 11 to 14 can load from fonts/
export const STYLED_FONTS = [
  '/templates/styled/fonts/KumbhSans-Regular.ttf',
  '/templates/styled/fonts/KumbhSans-Bold.ttf',
  '/templates/styled/fonts/PublicSans-Regular.ttf',
  '/templates/styled/fonts/PublicSans-Italic.ttf',
  '/templates/styled/fonts/PublicSans-SemiBold.ttf',
  '/templates/styled/fonts/PublicSans-Bold.ttf',
  ICON_FONT
]

export const TEMPLATE10_FONTS = [
  '/templates/template6/fonts/Montserrat-Light.otf',
  '/templates/template6/fonts/Montserrat-Bold.ttf',
  '/templates/styled/fonts/PublicSans-Bold.ttf',
  ICON_FONT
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

// FontAwesome 4 glyphs the templates use, defined without fontawesome.sty.
// The glyphs differ in width and height, so these two line them up:
// \icon{size}{glyph} centres a glyph on the capitals of the text beside it,
// and \iconbox{width}{size}{glyph} also centres it in a fixed width, so
// stacked icons share one centre line.
export const ICONS_PREAMBLE = String.raw`
\newfontfamily\FA{FontAwesome}[Path=fonts/,Extension=.otf]
\newcommand\iconPhone{{\FA\symbol{"F10B}}}
\newcommand\iconEmail{{\FA\symbol{"F0E0}}}
\newcommand\iconLinkedin{{\FA\symbol{"F08C}}}
\newcommand\iconGithub{{\FA\symbol{"F09B}}}
\newcommand\iconGlobe{{\FA\symbol{"F0AC}}}
\newcommand\iconAddress{{\FA\symbol{"F041}}}
% The height of a capital H (character 72) in the current font
\newcommand\capheight{\fontcharht\font72 }
\newcommand\icon[2]{\leavevmode
  \setbox0\hbox{\fontsize{#1}{#1}\selectfont #2}%
  \dimen0=\dimexpr(\capheight-\ht0+\dp0)/2\relax
  \ht0=0pt \dp0=0pt \raise\dimen0\box0 }
\newcommand\iconbox[3]{\makebox[#1][c]{\icon{#2}{#3}}}
% Where a shown URL may wrap. Off, so it cannot change the letter spacing.
\newcommand\urlbreak{}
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

// The URL shown without its scheme, www. or trailing slash, escaped, with a
// place to wrap after each / . and -
export function displayUrl(url: string) {
  const shown = url
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/^www\./i, '')
  // Not /\/+$/, which takes seconds on a long run of slashes
  let end = shown.length
  while (shown[end - 1] === '/') end--
  return esc(shown.slice(0, end)).replace(/[/.-]/g, '$&\\urlbreak ')
}

// A clickable link, adding https:// when the user left out the scheme
export function link(url: string, text?: string) {
  // A port, as in example.com:8080, is not a scheme
  const target = /^([a-z][a-z0-9+.-]*:\/\/|mailto:|tel:)/i.test(url)
    ? url
    : `https://${url}`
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

// The {} after \item keeps a leading [ in the text from being read as a label.
// A bulleted list in the template's own `bullets` list, or nothing
export function bulletList(items: string[]) {
  const filled = items.filter(Boolean)
  if (!filled.length) return ''
  return [
    '\\begin{bullets}',
    ...filled.map((item) => `\\item {} ${item}`),
    '\\end{bullets}'
  ].join('\n')
}
