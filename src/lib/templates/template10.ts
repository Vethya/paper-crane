// Sand: a beige sidebar with brown timeline pins and blue links.
import type { FormValues } from '../../types'
import {
  ICONS_PREAMBLE,
  dateRange,
  degree,
  joinParts,
  link,
  renderSections,
  splitColumns,
  websiteKind,
  type SectionRenderers
} from './styled'

const r = String.raw

const SIDEBAR = ['profile', 'education', 'skills'] as const

const WEBSITE_ICONS = {
  linkedin: r`{\color{linkedin}\iconLinkedin}`,
  github: r`\iconGithub`,
  website: r`\iconGlobe`
}

function contact(values: FormValues) {
  const { name, email, phone, location, website } = values.basics ?? {}
  const rows = [
    phone && r`\contactrow{\iconPhone}{${phone}}`,
    email && r`\contactrow{\iconEmail}{${email}}`,
    website &&
      r`\contactrow{${WEBSITE_ICONS[websiteKind(website)]}}{\underline{${link(
        website,
        websiteKind(website) === 'linkedin' && name ? name : undefined
      )}}}`,
    location?.address && r`\contactrow{\iconAddress}{${location.address}}`
  ].filter(Boolean)

  if (!rows.length) return ''
  return [r`\sectionhead{Contact}`, ...rows].join('\n')
}

const renderers: SectionRenderers = {
  profile: contact,

  education({ education, headings }) {
    if (!education) return ''
    const entries = education.map((school) => {
      const meta = joinParts([
        dateRange(school.startDate, school.endDate),
        school.location,
        school.score
      ])
      return [
        r`\educationentry{${degree(school.studyType, school.area)}}`,
        r`{${school.institution ?? ''}}{${meta}}`
      ].join('')
    })
    return [
      r`\sectionhead{${headings.education || 'Education'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  },

  skills({ skills, headings }) {
    if (!skills) return ''
    const lines = skills.map(({ name, keywords = [] }) => {
      const list = keywords.filter(Boolean).join(', ')
      return name ? r`\skillline{${name}:}{${list}}` : r`\skillline{}{${list}}`
    })
    return [r`\sectionhead{${headings.skills || 'Skills'}}`, ...lines].join(
      '\n'
    )
  },

  work({ work, headings }) {
    if (!work) return ''
    const entries = work.map((job) => {
      const meta = joinParts([
        job.company && r`\textcolor{link}{\underline{${job.company}}}`,
        dateRange(job.startDate, job.endDate),
        job.location
      ])
      const bullets = job.highlights.filter(Boolean)
      return [
        r`\workentry{${job.position ?? ''}}{${meta}}`,
        bullets.length
          ? r`\begin{bullets}` +
            bullets.map((item) => `\n\\item ${item}`).join('') +
            '\n\\end{bullets}'
          : ''
      ].join('\n')
    })
    return [
      r`\sectionhead{${headings.work || 'Experience'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  },

  projects({ projects, headings }) {
    if (!projects) return ''
    const items = projects.map(({ name, description, keywords = [], url }) => {
      const title = name && (url ? link(url, name) : name)
      const tags = keywords.filter(Boolean).join(', ')
      return joinParts(
        [
          title &&
            r`{\bfseries\textcolor{link}{\underline{${title}${description ? ':' : ''}}}}`,
          description,
          tags && r`\\{\color{muted}${tags}}`
        ],
        ' '
      )
    })
    return [
      r`\sectionhead{${headings.projects || 'Projects'}}`,
      r`\begin{bullets}`,
      ...items.map((item) => r`\item ${item}`),
      r`\end{bullets}`
    ].join('\n')
  },

  awards({ awards, headings }) {
    if (!awards) return ''
    const items = awards.map(({ title, summary, date, awarder }) => {
      const meta = joinParts([awarder, date])
      return joinParts(
        [
          title &&
            r`{\bfseries\textcolor{link}{${title}${summary ? ':' : ''}}}`,
          summary,
          meta && r`\\{\color{muted}${meta}}`
        ],
        ' '
      )
    })
    return [
      r`\sectionhead{${headings.awards || 'Awards'}}`,
      r`\begin{bullets}`,
      ...items.map((item) => r`\item ${item}`),
      r`\end{bullets}`
    ].join('\n')
  }
}

const PREAMBLE = r`
\documentclass[10pt]{article}
\usepackage[a4paper,left=38.3bp,right=23bp,top=40bp,bottom=36bp]{geometry}
\usepackage{fontspec}
\usepackage{xcolor}
\usepackage{paracol}
\usepackage{tikz}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}

\definecolor{sand}{HTML}{F1EAE2}
\definecolor{bark}{HTML}{745237}
\definecolor{link}{HTML}{1F80FF}
\definecolor{linkedin}{HTML}{2197BD}
\definecolor{muted}{HTML}{6B6259}

\setmainfont{KumbhSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Light,BoldFont=*-Bold,LetterSpace=7]
\newfontfamily\regularfont{KumbhSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Regular,BoldFont=*-Bold,LetterSpace=6]
\newfontfamily\displayfont{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Bold]
${ICONS_PREAMBLE}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedright
\hyphenpenalty=10000
\exhyphenpenalty=10000
\setlength{\columnsep}{41.2bp}
\columnratio{0.3433}
\fontsize{8.7bp}{15.2bp}\selectfont

% The beige sidebar, behind every page
\AddToHook{shipout/background}{%
  \setlength{\unitlength}{1bp}%
  \put(17.5,-827.5){\color{sand}\rule{211.5bp}{813.2bp}}}

\newcommand\sectionhead[1]{%
  {\displayfont\fontsize{19bp}{22bp}\selectfont #1\par}\vspace{9bp}}
\newcommand\sectiongap{\par\vspace{19bp}}
\newcommand\entrygap{\par\vspace{11.5bp}}

\newcommand\contactrow[2]{%
  \par\noindent
  \makebox[15bp][c]{\color{bark}\fontsize{13bp}{13bp}\selectfont #1}%
  \hspace{9.3bp}{\color{bark}\rule[-4.5bp]{0.75bp}{16.1bp}}\hspace{7.2bp}%
  \parbox[t]{\dimexpr\linewidth-31.8bp}{\raggedright #2}\par\vspace{11.5bp}}

\newcommand\educationentry[3]{%
  {\regularfont\fontsize{11.59bp}{15.9bp}\selectfont #1\par}%
  \vspace{5.7bp}%
  {\bfseries\underline{#2}\par}%
  \vspace{2.4bp}%
  {\fontsize{7.7bp}{10bp}\selectfont #3\par}}

\newcommand\skillline[2]{{\bfseries #1} #2\par}

\newcommand\workentry[2]{%
  \par\noindent
  \tikz[overlay,baseline=0]{%
    \fill[bark] (6.25bp,4.6bp) ellipse (5.45bp and 4.75bp);
    \draw[bark,line width=0.75bp] (6.2bp,4bp) -- (6.2bp,-12.2bp);}%
  {\leftskip=20.9bp
    {\regularfont\fontsize{11.59bp}{14.8bp}\selectfont #1\par}
    {\fontsize{8.7bp}{12bp}\selectfont #2\par}}%
  \vspace{4.3bp}}

\newlist{bullets}{itemize}{1}
\setlist[bullets]{
  label={\tikz[baseline=-1.75bp]\fill (0,0) circle (1.35bp);},
  leftmargin=14.4bp, labelwidth=10.3bp, labelsep=0pt, align=left,
  topsep=0pt, partopsep=0pt, itemsep=0pt, parsep=0pt,
  before={\fontsize{8bp}{14bp}\selectfont}}
`

function template10(values: FormValues) {
  const [side, main] = splitColumns(values.sections, SIDEBAR)
  const name = values.basics?.name
  const header = name
    ? r`{\displayfont\fontsize{24bp}{28bp}\selectfont ${name}\par}\vspace{24bp}`
    : ''

  return [
    PREAMBLE,
    r`\begin{document}`,
    r`\begin{paracol}{2}`,
    renderSections(side, renderers, values, r`\sectiongap`),
    r`\switchcolumn`,
    header,
    renderSections(main, renderers, values, r`\sectiongap`),
    r`\end{paracol}`,
    r`\end{document}`
  ].join('\n')
}

export default template10
