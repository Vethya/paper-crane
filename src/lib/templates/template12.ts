// Teal: a full-width teal band with the name and contact details, then one
// column with section titles set as teal tags and dates on the right.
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
  type SectionRenderers
} from './styled'

const r = String.raw

const renderers: SectionRenderers = {
  // The contact details sit in the header band instead
  profile: () => '',

  education({ education, headings }) {
    if (!education) return ''
    const entries = education.map(
      (school) =>
        r`\entry{${degree(school.studyType, school.area)}}{${dateRange(school.startDate, school.endDate, ' -- ')}}{${joinParts(
          [
            school.institution && r`{\color{teal}${school.institution}}`,
            school.location,
            school.score
          ]
        )}}`
    )
    return [
      r`\tag{${headings.education || 'Education'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  },

  skills({ skills, headings }) {
    if (!skills) return ''
    const rows = skills.map(
      ({ name, keywords = [] }) =>
        r`\skillrow{${name ?? ''}}{${keywords.filter(Boolean).join(', ')}}`
    )
    return [r`\tag{${headings.skills || 'Skills'}}`, ...rows].join('\n')
  },

  work({ work, headings }) {
    if (!work) return ''
    const entries = work.map((job) =>
      [
        r`\entry{${job.position ?? ''}}{${dateRange(job.startDate, job.endDate, ' -- ')}}{${joinParts(
          [job.company && r`{\color{teal}${job.company}}`, job.location]
        )}}`,
        bulletList(job.highlights)
      ].join('\n')
    )
    return [
      r`\tag{${headings.work || 'Experience'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  },

  projects({ projects, headings }) {
    if (!projects) return ''
    const entries = projects.map(({ name, description, keywords = [], url }) =>
      [
        r`\entry{${name ?? ''}}{${url ? link(url) : ''}}{${keywords.filter(Boolean).join(' · ')}}`,
        description && r`\vspace{1bp}${description}\par`
      ]
        .filter(Boolean)
        .join('\n')
    )
    return [
      r`\tag{${headings.projects || 'Projects'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  },

  awards({ awards, headings }) {
    if (!awards) return ''
    const entries = awards.map(({ title, summary, date, awarder }) =>
      [
        r`\entry{${title ?? ''}}{${date ?? ''}}{${awarder ? r`{\color{teal}${awarder}}` : ''}}`,
        summary && r`\vspace{1bp}${summary}\par`
      ]
        .filter(Boolean)
        .join('\n')
    )
    return [
      r`\tag{${headings.awards || 'Awards'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  }
}

const PREAMBLE = r`
\documentclass[10pt]{article}
\usepackage[a4paper,left=40bp,right=40bp,top=36bp,bottom=36bp]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}

\definecolor{teal}{HTML}{0F766E}
\definecolor{foam}{HTML}{CCEDE8}
\definecolor{ink}{HTML}{1C2B2A}
\definecolor{muted}{HTML}{5E6B6A}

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
\renewcommand\normalsize{\fontsize{9bp}{13.2bp}\selectfont}
\renewcommand\small{\fontsize{8.2bp}{11.5bp}\selectfont}
\normalsize
\color{ink}

\newcommand\headertext[2]{%
  {\display\fontsize{26bp}{30bp}\selectfont #1\par}%
  \if\relax\detokenize{#2}\relax\else\vspace{9bp}{\small #2\par}\fi}

% The teal band across the top of the first page, as tall as its content
\newcommand\header[3]{%
  \vspace*{-\dimexpr37bp+\topskip\relax}%
  \noindent\makebox[\linewidth][l]{\hspace*{-40bp}%
  \colorbox{teal}{\parbox{\paperwidth}{%
    \color{white}%
    \if\relax\detokenize{#3}\relax
      \leftskip=40bp\rightskip=40bp plus 1fil
      \vspace{30bp}\headertext{#1}{#2}\vspace{22bp}%
    \else
      \vspace{20bp}\hspace*{40bp}%
      \begin{minipage}{\dimexpr\paperwidth-192bp}\raggedright\hrule height 0pt width\hsize\headertext{#1}{#2}\end{minipage}%
      \hspace{20bp}#3\par\vspace{20bp}%
    \fi}}}%
  \par\vspace{18bp}}
\setlength{\fboxsep}{0pt}

% One contact detail in the band: a pale icon, then the text
\newcommand\contact[2]{%
  \mbox{{\color{foam}\icon{9.5bp}{#1}}\hspace{5bp}#2}}
\newcommand\contactsep{\hspace{14bp plus 4bp}\allowbreak}

\newcommand\sectiongap{\par\vspace{15bp}}
\newcommand\entrygap{\par\vspace{8bp}}

% A section title as a teal tag with a thin rule running to the margin
\newcommand\tag[1]{%
  \noindent\tikz[baseline=(t.base)]\node[fill=teal,text=white,rounded corners=2bp,
    inner xsep=6bp,inner ysep=3.2bp](t){\spaced\fontsize{9bp}{11bp}\selectfont\MakeUppercase{#1}};%
  \hspace{6bp}{\color{teal}\leaders\hrule height 2.7bp depth -2.1bp\hfill}\par
  \nobreak\vspace{8bp}\nobreak}

\newcommand\entry[3]{%
  \if\relax\detokenize{#1#2}\relax\else
    {\semibold\fontsize{10.3bp}{13bp}\selectfont #1}\hfill{\small\color{muted}#2}\par\nobreak
  \fi
  \if\relax\detokenize{#3}\relax\else{\color{muted}#3\par}\fi}

% Keywords line up in a column, unless the label is too wide for it
\newcommand\skillrow[2]{%
  \hangindent=86bp\hangafter=1
  \setbox0\hbox{\semibold #1}%
  \ifdim\wd0>80bp {\semibold #1}\hspace{8bp}\else\makebox[86bp][l]{\semibold #1}\fi#2\par\vspace{2bp}}

\newlist{bullets}{itemize}{1}
\setlist[bullets]{
  label={\tikz[baseline=-2.3bp]\fill[teal] (0,0) circle (1.5bp);},
  leftmargin=12bp, labelsep=6bp,
  topsep=3bp, partopsep=0pt, itemsep=1.5bp, parsep=0pt}
`

function template12(values: FormValues) {
  const { name = '', summary, image } = values.basics ?? {}
  const contact = values.sections.includes('profile')
    ? contactItems(values)
        .map(({ icon, text }) => r`\contact{${icon}}{${text}}`)
        .join('\\contactsep\n')
    : ''

  return [
    PREAMBLE,
    r`\begin{document}`,
    name || contact || image
      ? r`\header{${name}}{${contact}}{${image ? r`\photo{92bp}{2.5bp}{white}` : ''}}`
      : '',
    summary ? r`\tag{Profile}${summary}\par\sectiongap` : '',
    renderSections(values.sections, renderers, values, r`\sectiongap`),
    r`\end{document}`
  ].join('\n')
}

export default template12
