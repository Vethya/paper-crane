// Slate and amber: a centred name over two equal columns, amber underlines
// under the headings and skills set as tags with round corners.
import type { FormValues } from '../../types'
import {
  ICONS_PREAMBLE,
  PHOTO_PREAMBLE,
  bulletList,
  contactItems,
  dateRange,
  degree,
  displayUrl,
  joinParts,
  link,
  renderSections,
  splitColumns,
  type SectionRenderers
} from './styled'

const r = String.raw

const RIGHT_COLUMN = ['education', 'skills', 'awards'] as const

const renderers: SectionRenderers = {
  // The contact details sit under the name instead
  profile: () => '',

  education({ education, headings }) {
    if (!education) return ''
    const entries = education.map((school) =>
      [
        r`\entry{${degree(school.studyType, school.area)}}{}`,
        r`{${joinParts([
          school.institution && r`{\color{slate}${school.institution}}`,
          school.location
        ])}}`,
        r`{${joinParts([dateRange(school.startDate, school.endDate, ' -- '), school.score])}}`
      ].join('')
    )
    return [
      r`\heading{${headings.education || 'Education'}}`,
      entries.join('\n\\vspace{8bp}\n')
    ].join('\n')
  },

  skills({ skills, headings }) {
    if (!skills) return ''
    const groups = skills.map(({ name, keywords = [] }) => {
      const tags = keywords
        .filter(Boolean)
        .map((keyword) => r`\skilltag{${keyword}}`)
        .join('\\tagsep\n')
      return [
        name && r`{\semibold ${name}\par}\vspace{3bp}`,
        tags && r`{\tagrow ${tags}\par}`
      ]
        .filter(Boolean)
        .join('\n')
    })
    return [
      r`\heading{${headings.skills || 'Skills'}}`,
      groups.join('\n\\vspace{6bp}\n')
    ].join('\n')
  },

  work({ work, headings }) {
    if (!work) return ''
    const entries = work.map((job) =>
      [
        r`\entry{${job.position ?? ''}}{${dateRange(job.startDate, job.endDate, ' -- ')}}`,
        r`{${joinParts([job.company && r`{\color{slate}${job.company}}`, job.location])}}{}`,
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
        r`\entry{${name ?? ''}}{}{${url ? link(url, r`\fiturl{${displayUrl(url)}}`) : ''}}{${keywords.filter(Boolean).join(', ')}}`,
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
        r`\entry{${title ?? ''}}{}{${awarder ? r`{\color{slate}${awarder}}` : ''}}{${date ?? ''}}`,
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
\usepackage[a4paper,left=36bp,right=36bp,top=36bp,bottom=36bp]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{paracol}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}

\definecolor{slate}{HTML}{334155}
\definecolor{amber}{HTML}{D97706}
\definecolor{amberlight}{HTML}{FDEBC8}
\definecolor{ink}{HTML}{1F2937}
\definecolor{muted}{HTML}{64748B}

\setmainfont{KumbhSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Regular,BoldFont=*-Bold]
\newfontfamily\display{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Bold]
\newfontfamily\semibold{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-SemiBold]
\newfontfamily\spaced{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Bold,LetterSpace=10]
${ICONS_PREAMBLE}
${PHOTO_PREAMBLE}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedright
\hyphenpenalty=10000
\exhyphenpenalty=10000
\setlength{\columnsep}{28bp}
\columnratio{0.5}
\renewcommand\normalsize{\fontsize{9bp}{13bp}\selectfont}
\renewcommand\small{\fontsize{8.2bp}{11.5bp}\selectfont}
\normalsize
\color{ink}

\newcommand\header[3]{%
  {\centering
   {\display\color{slate}\fontsize{28bp}{32bp}\selectfont #1\par}%
   \if\relax\detokenize{#2}\relax\else\vspace{7bp}{\color{muted}#2\par}\fi
   \if\relax\detokenize{#3}\relax\else
     \vspace{9bp}{\leftskip=40bp plus 1fil\rightskip=\leftskip #3\par}\fi}%
  \vspace{12bp}{\color{slate}\rule{\linewidth}{0.8bp}}\par\vspace{16bp}}

% One contact detail under the name, with amber dots in between
\newcommand\contact[2]{\mbox{{\color{amber}\icon{9bp}{#1}}\hspace{4bp}#2}}
\newcommand\contactsep{\hspace{6bp plus 2bp}{\color{amber}\textbullet}\hspace{6bp plus 2bp}\allowbreak}

\newcommand\sectiongap{\par\vspace{16bp}}

% An uppercase slate heading with a short amber underline
\newcommand\heading[1]{%
  {\spaced\color{slate}\fontsize{11bp}{13bp}\selectfont\MakeUppercase{#1}\par}%
  \nointerlineskip\vspace{4bp}{\color{amber}\rule{26bp}{2.2bp}}\par
  \nobreak\vspace{8bp}\nobreak}

% A URL that wraps only when it is wider than the column
\newcommand\fiturl[1]{\setbox0\hbox{#1}%
  \ifdim\wd0>\linewidth\let\urlbreak\allowbreak\fi#1}

% Title and dates, then up to two muted lines
\newcommand\entry[4]{%
  \if\relax\detokenize{#1#2}\relax\else
    {\semibold\fontsize{10bp}{13bp}\selectfont #1}\hfill{\small\color{muted}#2}\par\nobreak
  \fi
  \if\relax\detokenize{#3}\relax\else{\color{muted}#3\par}\fi
  \if\relax\detokenize{#4}\relax\else{\small\color{muted}#4\par}\fi}

% Text too wide for the column wraps inside its tag
\newcommand\skilltag[1]{\setbox0\hbox{#1}%
  \ifdim\wd0>\dimexpr\linewidth-9bp\relax
    \tagbox{\parbox[t]{\dimexpr\linewidth-9bp}{\raggedright #1\strut}}%
  \else\tagbox{#1}\fi}
\newcommand\tagbox[1]{%
  \tikz[baseline=(t.base)]\node[fill=amberlight,text=ink,rounded corners=3bp,
    inner xsep=4.5bp,inner ysep=2.2bp](t){\strut #1};}
\newcommand\tagsep{\hspace{3bp plus 1bp}\allowbreak}
\newcommand\tagrow{\small\setlength{\baselineskip}{17bp}}

\newlist{bullets}{itemize}{1}
\setlist[bullets]{
  label={\tikz[baseline=-2.3bp]\fill[amber] (0,0) circle (1.5bp);},
  leftmargin=11bp, labelsep=5bp,
  topsep=2bp, partopsep=0pt, itemsep=1.5bp, parsep=0pt}
`

function template14(values: FormValues) {
  const [right, left] = splitColumns(values.sections, RIGHT_COLUMN)
  const { name = '', summary, image } = values.basics ?? {}
  const contact = values.sections.includes('profile')
    ? contactItems(values)
        .map(({ icon, text }) => r`\contact{${icon}}{${text}}`)
        .join('\\contactsep\n')
    : ''

  return [
    PREAMBLE,
    r`\begin{document}`,
    image ? r`{\centering\photo{92bp}{2.5bp}{amber}\par}\vspace{10bp}` : '',
    name || contact || summary
      ? r`\header{${name}}{${contact}}{${summary ?? ''}}`
      : '',
    r`\begin{paracol}{2}`,
    renderSections(left, renderers, values, r`\sectiongap`),
    r`\switchcolumn`,
    renderSections(right, renderers, values, r`\sectiongap`),
    r`\end{paracol}`,
    r`\end{document}`
  ].join('\n')
}

export default template14
