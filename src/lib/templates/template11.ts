// Navy: a full-height navy sidebar holding the name, with uppercase
// headings over thin rules in the main column.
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
      r`\sidehead{Contact}`,
      ...items.map(({ icon, text }) => r`\contactrow{${icon}}{${text}}`)
    ].join('\n')
  },

  education({ education, headings }) {
    if (!education) return ''
    const entries = education.map((school) =>
      [
        r`\educationentry{${degree(school.studyType, school.area)}}`,
        r`{${school.institution ?? ''}}`,
        r`{${joinParts([dateRange(school.startDate, school.endDate, ' -- '), school.location])}}`,
        r`{${school.score ?? ''}}`
      ].join('')
    )
    return [
      r`\sidehead{${headings.education || 'Education'}}`,
      entries.join('\n\\vspace{7bp}\n')
    ].join('\n')
  },

  skills({ skills, headings }) {
    if (!skills) return ''
    const groups = skills.map(
      ({ name, keywords = [] }) =>
        r`\skillgroup{${name ?? ''}}{${keywords.filter(Boolean).join(', ')}}`
    )
    return [r`\sidehead{${headings.skills || 'Skills'}}`, ...groups].join('\n')
  },

  work({ work, headings }) {
    if (!work) return ''
    const entries = work.map((job) =>
      [
        r`\entry{${job.position ?? ''}}{${dateRange(job.startDate, job.endDate, ' -- ')}}`,
        r`{${joinParts([job.company && r`{\color{navy}${job.company}}`, job.location])}}`,
        bulletList(job.highlights)
      ].join('\n')
    )
    return [
      r`\mainhead{${headings.work || 'Experience'}}`,
      entries.join('\n\\vspace{9bp}\n')
    ].join('\n')
  },

  projects({ projects, headings }) {
    if (!projects) return ''
    const entries = projects.map(
      ({ name, description, keywords = [], url }) => {
        const title = name && (url ? link(url, name) : name)
        const tags = keywords.filter(Boolean).join(' · ')
        return [
          r`\project{${title ?? ''}}{${url ? link(url) : ''}}`,
          description && r`${description}\par`,
          tags && r`{\color{muted}\small ${tags}\par}`
        ]
          .filter(Boolean)
          .join('\n')
      }
    )
    return [
      r`\mainhead{${headings.projects || 'Projects'}}`,
      entries.join('\n\\vspace{7bp}\n')
    ].join('\n')
  },

  awards({ awards, headings }) {
    if (!awards) return ''
    const entries = awards.map(({ title, summary, date, awarder }) =>
      [
        r`\entry{${title ?? ''}}{${date ?? ''}}{${awarder ? r`{\color{navy}${awarder}}` : ''}}`,
        summary && r`${summary}\par`
      ]
        .filter(Boolean)
        .join('\n')
    )
    return [
      r`\mainhead{${headings.awards || 'Awards'}}`,
      entries.join('\n\\vspace{7bp}\n')
    ].join('\n')
  }
}

const PREAMBLE = r`
\documentclass[10pt]{article}
\usepackage[a4paper,left=26bp,right=30bp,top=34bp,bottom=34bp]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{paracol}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}

\definecolor{navy}{HTML}{1F2A44}
\definecolor{ice}{HTML}{A9C1E8}
\definecolor{mist}{HTML}{D5DEEC}
\definecolor{ink}{HTML}{1E2533}
\definecolor{muted}{HTML}{5B6475}

\setmainfont{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Regular,ItalicFont=*-Italic,BoldFont=*-Bold]
\newfontfamily\semibold{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-SemiBold,BoldFont=*-Bold]
\newfontfamily\spaced{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-SemiBold,LetterSpace=12]
${ICONS_PREAMBLE}
${PHOTO_PREAMBLE}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedright
\hyphenpenalty=10000
\exhyphenpenalty=10000
\setlength{\columnsep}{36bp}
\columnratio{0.32}
\renewcommand\normalsize{\fontsize{9bp}{13bp}\selectfont}
\renewcommand\small{\fontsize{8bp}{11.5bp}\selectfont}
\normalsize
\color{ink}

% The navy sidebar, full height on every page
\AddToHook{shipout/background}{%
  \setlength{\unitlength}{1bp}%
  \put(0,-842){\color{navy}\rule{205bp}{842bp}}}

\newcommand\sidegap{\par\vspace{18bp}}
\newcommand\maingap{\par\vspace{16bp}}

\newcommand\name[1]{%
  {\color{white}\bfseries\fontsize{22bp}{25bp}\selectfont #1\par}%
  \vspace{10bp}{\color{ice}\rule{28bp}{2bp}}\par\vspace{20bp}}

\newcommand\sidehead[1]{%
  {\spaced\fontsize{9bp}{11bp}\selectfont\color{ice}\MakeUppercase{#1}\par}%
  \nointerlineskip\vspace{4bp}{\color{ice}\rule{\linewidth}{0.4bp}}\par\vspace{7bp}}

\newcommand\contactrow[2]{%
  {\color{ice}\iconbox{10bp}{10bp}{#1}}\hspace{6bp}%
  \parbox[t]{\dimexpr\linewidth-16bp}{\raggedright #2}\par\vspace{4bp}}

\newcommand\educationentry[4]{%
  \if\relax\detokenize{#1}\relax\else{\semibold #1\par}\fi
  \if\relax\detokenize{#2}\relax\else{\color{mist}#2\par}\fi
  {\small\color{ice}#3\par}%
  \if\relax\detokenize{#4}\relax\else{\small\color{ice}#4\par}\fi}

\newcommand\skillgroup[2]{%
  \if\relax\detokenize{#1}\relax\else{\semibold #1\par}\fi
  {\color{mist}#2\par}\vspace{5bp}}

\newcommand\mainhead[1]{%
  {\spaced\fontsize{11bp}{13bp}\selectfont\color{navy}\MakeUppercase{#1}\par}%
  \nointerlineskip\vspace{4bp}{\color{navy}\rule{\linewidth}{0.6bp}}\par\nobreak\vspace{8bp}\nobreak}

\newcommand\entry[3]{%
  \if\relax\detokenize{#1#2}\relax\else
    {\semibold\fontsize{10.5bp}{13bp}\selectfont #1}\hfill{\small\color{muted}#2}\par\nobreak
  \fi
  \if\relax\detokenize{#3}\relax\else{\color{muted}#3\par}\fi
  \vspace{2bp}}

\newcommand\project[2]{%
  {\semibold\fontsize{10.5bp}{13bp}\selectfont\color{navy}#1}\hfill{\small\color{muted}#2}\par
  \vspace{1bp}}

\newlist{bullets}{itemize}{1}
\setlist[bullets]{
  label={\color{navy}\rule[\dimexpr(1ex-3bp)/2\relax]{3bp}{3bp}},
  leftmargin=11bp, labelsep=6bp,
  topsep=0pt, partopsep=0pt, itemsep=1.5bp, parsep=0pt}
`

function template11(values: FormValues) {
  const [side, main] = splitColumns(values.sections, SIDEBAR)
  const { name, summary, image } = values.basics ?? {}

  return [
    PREAMBLE,
    r`\begin{document}`,
    r`\begin{paracol}{2}`,
    r`\color{white}`,
    image ? r`\photo{104bp}{2.5bp}{ice}\par\vspace{16bp}` : '',
    name ? r`\name{${name}}` : '',
    renderSections(side, renderers, values, r`\sidegap`),
    r`\switchcolumn`,
    r`\color{ink}`,
    summary ? r`\mainhead{Profile}${summary}\par\maingap` : '',
    renderSections(main, renderers, values, r`\maingap`),
    r`\end{paracol}`,
    r`\end{document}`
  ].join('\n')
}

export default template11
