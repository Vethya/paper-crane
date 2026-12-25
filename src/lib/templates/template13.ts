// Maroon: a light rose sidebar on the right, with maroon headings that
// start with a small square marker.
import type { FormValues } from '../../types'
import {
  ICONS_PREAMBLE,
  PHOTO_PREAMBLE,
  bulletList,
  contactItems,
  dateRange,
  degree,
  joinParts,
  link,
  renderSections,
  splitColumns,
  type SectionRenderers
} from './styled'

const r = String.raw

const SIDEBAR = ['profile', 'education', 'skills'] as const

const renderers: SectionRenderers = {
  profile(values) {
    const items = contactItems(values)
    if (!items.length) return ''
    return [
      r`\heading{Contact}`,
      ...items.map(({ icon, text }) => r`\contactrow{${icon}}{${text}}`)
    ].join('\n')
  },

  education({ education, headings }) {
    if (!education) return ''
    const entries = education.map((school) =>
      [
        r`\sideentry{${degree(school.studyType, school.area)}}`,
        r`{${school.institution ?? ''}}`,
        r`{${joinParts([dateRange(school.startDate, school.endDate, ' -- '), school.location, school.score])}}`
      ].join('')
    )
    return [
      r`\heading{${headings.education || 'Education'}}`,
      entries.join('\n\\vspace{8bp}\n')
    ].join('\n')
  },

  skills({ skills, headings }) {
    if (!skills) return ''
    const groups = skills.map(
      ({ name, keywords = [] }) =>
        r`\sideentry{${name ?? ''}}{}{${keywords.filter(Boolean).join(', ')}}`
    )
    return [
      r`\heading{${headings.skills || 'Skills'}}`,
      groups.join('\n\\vspace{5bp}\n')
    ].join('\n')
  },

  work({ work, headings }) {
    if (!work) return ''
    const entries = work.map((job) =>
      [
        r`\entry{${job.position ?? ''}}{${dateRange(job.startDate, job.endDate, ' -- ')}}`,
        r`{${joinParts([job.company && r`{\color{maroon}${job.company}}`, job.location])}}`,
        bulletList(job.highlights)
      ].join('\n')
    )
    return [
      r`\heading{${headings.work || 'Experience'}}`,
      entries.join('\n\\vspace{9bp}\n')
    ].join('\n')
  },

  projects({ projects, headings }) {
    if (!projects) return ''
    const entries = projects.map(({ name, description, keywords = [], url }) =>
      [
        r`\entry{${name ?? ''}}{${url ? link(url) : ''}}{${keywords.filter(Boolean).join(', ')}}`,
        description && r`${description}\par`
      ]
        .filter(Boolean)
        .join('\n')
    )
    return [
      r`\heading{${headings.projects || 'Projects'}}`,
      entries.join('\n\\vspace{7bp}\n')
    ].join('\n')
  },

  awards({ awards, headings }) {
    if (!awards) return ''
    const entries = awards.map(({ title, summary, date, awarder }) =>
      [
        r`\entry{${title ?? ''}}{${date ?? ''}}{${awarder ? r`{\color{maroon}${awarder}}` : ''}}`,
        summary && r`${summary}\par`
      ]
        .filter(Boolean)
        .join('\n')
    )
    return [
      r`\heading{${headings.awards || 'Awards'}}`,
      entries.join('\n\\vspace{7bp}\n')
    ].join('\n')
  }
}

const PREAMBLE = r`
\documentclass[10pt]{article}
\usepackage[a4paper,left=40bp,right=24bp,top=38bp,bottom=36bp]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{paracol}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}

\definecolor{maroon}{HTML}{7A1F3D}
\definecolor{rose}{HTML}{F8E8EC}
\definecolor{ink}{HTML}{2A1E22}
\definecolor{muted}{HTML}{6E5A61}

\setmainfont{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Regular,ItalicFont=*-Italic,BoldFont=*-Bold]
\newfontfamily\semibold{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-SemiBold,BoldFont=*-Bold]
\newfontfamily\display{KumbhSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Bold]
${ICONS_PREAMBLE}
${PHOTO_PREAMBLE}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedright
\hyphenpenalty=10000
\exhyphenpenalty=10000
\setlength{\columnsep}{34bp}
\columnratio{0.64}
\renewcommand\normalsize{\fontsize{9bp}{13bp}\selectfont}
\renewcommand\small{\fontsize{8.2bp}{11.5bp}\selectfont}
\normalsize
\color{ink}

% The rose sidebar on the right, full height on every page
\AddToHook{shipout/background}{%
  \setlength{\unitlength}{1bp}%
  \put(375,-842){\color{rose}\rule{221bp}{842bp}}}

\newcommand\sectiongap{\par\vspace{17bp}}

\newcommand\name[1]{%
  {\display\color{maroon}\fontsize{28bp}{32bp}\selectfont #1\par}%
  \vspace{6bp}{\color{maroon}\rule{\linewidth}{1.2bp}}\par\vspace{16bp}}

% A heading that starts with a small maroon square
\newcommand\heading[1]{%
  {\color{maroon}\semibold\fontsize{12bp}{14bp}\selectfont
   \rule[\dimexpr(\capheight-6.5bp)/2\relax]{6.5bp}{6.5bp}\hspace{7bp}#1\par}%
  \nobreak\vspace{7bp}\nobreak}

\newcommand\contactrow[2]{%
  {\color{maroon}\iconbox{10bp}{10bp}{#1}}\hspace{6bp}%
  \parbox[t]{\dimexpr\linewidth-16bp}{\raggedright #2}\par\vspace{4.5bp}}

\newcommand\sideentry[3]{%
  \if\relax\detokenize{#1}\relax\else{\semibold #1\par}\fi
  \if\relax\detokenize{#2}\relax\else{\color{maroon}#2\par}\fi
  \if\relax\detokenize{#3}\relax\else{\color{muted}#3\par}\fi}

\newcommand\entry[3]{%
  \if\relax\detokenize{#1#2}\relax\else
    {\semibold\fontsize{10.3bp}{13bp}\selectfont #1}\hfill{\small\color{muted}#2}\par\nobreak
  \fi
  \if\relax\detokenize{#3}\relax\else{\color{muted}#3\par}\fi}

\newlist{bullets}{itemize}{1}
\setlist[bullets]{
  label={\color{maroon}\textbf{--}},
  leftmargin=12bp, labelsep=5bp,
  topsep=2bp, partopsep=0pt, itemsep=1.5bp, parsep=0pt}
`

function template13(values: FormValues) {
  const [side, main] = splitColumns(values.sections, SIDEBAR)
  const { name, summary, image } = values.basics ?? {}

  return [
    PREAMBLE,
    r`\begin{document}`,
    r`\begin{paracol}{2}`,
    name ? r`\name{${name}}` : '',
    summary ? r`${summary}\par\sectiongap` : '',
    renderSections(main, renderers, values, r`\sectiongap`),
    r`\switchcolumn`,
    // Line the sidebar up with the first heading under the name
    image
      ? r`{\centering\photo{120bp}{2.5bp}{maroon}\par}\vspace{20bp}`
      : name
        ? r`\vspace*{46bp}`
        : '',
    renderSections(side, renderers, values, r`\sectiongap`),
    r`\end{paracol}`,
    r`\end{document}`
  ].join('\n')
}

export default template13
