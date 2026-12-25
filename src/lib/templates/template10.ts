// Sand: a beige sidebar with brown timeline pins and blue links.
import type { FormValues } from '../../types'
import {
  ICONS_PREAMBLE,
  PHOTO_PREAMBLE,
  dateRange,
  degree,
  displayUrl,
  joinParts,
  link,
  renderSections,
  splitColumns,
  websiteKind,
  type SectionRenderers
} from './styled'

const r = String.raw

const SIDEBAR = ['profile', 'education', 'skills'] as const

// Each icon with its size, picked so they look alike next to each other
const WEBSITE_ICONS = {
  linkedin: r`{11bp}{\color{linkedin}\iconLinkedin}`,
  github: r`{13bp}{\iconGithub}`,
  website: r`{13bp}{\iconGlobe}`
}

function contact(values: FormValues) {
  const { name, email, phone, location, website } = values.basics ?? {}
  const rows = [
    phone && r`\contactrow{24bp}{\iconPhone}{${phone}}`,
    email && r`\contactrow{12.5bp}{\iconEmail}{${email}}`,
    website &&
      r`\contactrow${WEBSITE_ICONS[websiteKind(website)]}{${link(
        website,
        r`\ul{${websiteKind(website) === 'linkedin' && name ? name : displayUrl(website)}}`
      )}}`,
    location?.address && r`\contactrow{15bp}{\iconAddress}{${location.address}}`
  ].filter(Boolean)

  if (!rows.length) return ''
  return [
    r`\sectionhead[6.8bp]{Contact}`,
    rows.join('\n\\contactgap\n'),
    r`\vspace{3.5bp}`
  ].join('\n')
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
      r`\sectionhead[6.5bp]{${headings.education || 'Education'}}`,
      entries.join('\n\\entrygap\n')
    ].join('\n')
  },

  skills({ skills, headings }) {
    if (!skills) return ''
    const lines = skills.map(({ name, keywords = [] }) => {
      const list = keywords.filter(Boolean).join(', ')
      return name ? r`\skillline{${name}:}{${list}}` : r`\skillline{}{${list}}`
    })
    return [
      r`\sectionhead[3.6bp]{${headings.skills || 'Skills'}}`,
      ...lines
    ].join('\n')
  },

  work({ work, headings }) {
    if (!work) return ''
    const entries = work.map((job) => {
      const meta = joinParts([
        job.company && r`\textcolor{link}{\ul{${job.company}}}`,
        dateRange(job.startDate, job.endDate),
        job.location
      ])
      const bullets = job.highlights.filter(Boolean)
      return [
        r`\workentry{${job.position ?? ''}}{${meta}}`,
        bullets.length
          ? r`\begin{bullets}` +
            bullets.map((item) => `\n\\item {} ${item}`).join('') +
            '\n\\end{bullets}'
          : ''
      ].join('\n')
    })
    return [
      r`\sectionhead[12.7bp]{${headings.work || 'Experience'}}`,
      entries.join('\n\\workgap\n')
    ].join('\n')
  },

  projects({ projects, headings }) {
    if (!projects) return ''
    const items = projects.map(({ name, description, keywords = [], url }) => {
      const text = name && r`\ul{${name}}`
      const title = text && (url ? link(url, text) : text)
      const tags = keywords.filter(Boolean).join(', ')
      return joinParts(
        [
          title &&
            r`{\bfseries\textcolor{link}{${title}}${description ? ':' : ''}}`,
          description,
          tags && r`\\{\color{muted}${tags}}`
        ],
        ' '
      )
    })
    return [
      r`\sectionhead[5.6bp]{${headings.projects || 'Projects'}}`,
      r`\begin{bullets}`,
      ...items.map((item) => r`\item {} ${item}`),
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
            r`{\bfseries\textcolor{link}{${title}}${summary ? ':' : ''}}`,
          summary,
          meta && r`\\{\color{muted}${meta}}`
        ],
        ' '
      )
    })
    return [
      r`\sectionhead[5.6bp]{${headings.awards || 'Awards'}}`,
      r`\begin{bullets}`,
      ...items.map((item) => r`\item {} ${item}`),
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

% Stands in for Garet, the reference design's font, whose license may not
% allow bundling it. The scale matches Garet's x-height, and the spacing
% matches its letter and word gaps.
\setmainfont{Montserrat}[Path=fonts/,Scale=0.981,WordSpace=0.86,
  UprightFont=*-Light.otf,UprightFeatures={LetterSpace=4.7},
  BoldFont=*-Bold.ttf,BoldFeatures={LetterSpace=3.6}]
\newfontfamily\displayfont{PublicSans}[Path=fonts/,Extension=.ttf,UprightFont=*-Bold]
${ICONS_PREAMBLE}
${PHOTO_PREAMBLE}

\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedright
\hyphenpenalty=10000
\exhyphenpenalty=10000
\setlength{\columnsep}{37.4bp}
\columnratio{0.3482}
\renewcommand\normalsize{\fontsize{8.7bp}{15.2bp}\selectfont}
\normalsize

% The beige sidebar, behind every page
\AddToHook{shipout/background}{%
  \setlength{\unitlength}{1bp}%
  \put(17.5,-827.5){\color{sand}\rule{211.5bp}{813.2bp}}}

% With a photo, the first page opens like the reference: a white corner cut
% out of the sidebar, the photo in a white circle over its edge, and the name
% block centred beside it
\newcommand\photocorner{%
  \AddToHookNext{shipout/background}{%
    \setlength{\unitlength}{1bp}%
    \put(124.3,-260.3){\color{white}\rule{448bp}{215.3bp}}%
    \put(126.1,-152.65){\makebox(0,0){\photo{144.4bp}{6bp}{white}}}}}
\newcommand\photoheader[1]{%
  \setbox0\vbox{\leftskip=9.5bp #1}%
  \ifdim\dimexpr\ht0+\dp0\relax<215bp
    \vbox to 232bp{\vspace*{5bp}\vbox to 215bp{\vfil\unvbox0\vfil}\vfil}%
  \else\unvbox0\vspace{17bp}\fi}

% The space under a heading differs per section in the reference design
\newcommand\sectionhead[2][9bp]{%
  {\displayfont\fontsize{19bp}{22bp}\selectfont #2\par}\vspace{#1}}
\newcommand\sidegap{\par\vspace{17.2bp}}
\newcommand\maingap{\par\vspace{21.2bp}}
\newcommand\entrygap{\par\vspace{11.5bp}}
\newcommand\workgap{\par\vspace{15.2bp}}

% An underline at a fixed depth, like the reference, not below descenders.
% Text wider than the line is underlined word by word, so it can wrap.
\newcommand\ulbox{\rlap{\rule[-0.17em]{\wd0}{0.084em}}\box0 }
\newcommand\ul[1]{\leavevmode\setbox0\hbox{#1}%
  \ifdim\wd0>\linewidth
    {\def\urlbreak{\egroup\ulbox\allowbreak\setbox0\hbox\bgroup}\ulwords#1 \ulend}%
  \else\ulbox\fi}
\def\ulwords#1 #2\ulend{\setbox0\hbox\bgroup#1\egroup\ulbox
  \if\relax\detokenize{#2}\relax\else
    \leaders\hrule height-0.086em depth0.17em\hskip\fontdimen2\font\relax
    \ulwords#2\ulend\fi}

% Icon size, icon, text
\newcommand\contactrow[3]{%
  \par\noindent
  {\color{bark}\iconbox{15bp}{#1}{#2}}%
  \hspace{9.3bp}{\color{bark}\rule[-4.9bp]{0.75bp}{16.1bp}}\hspace{6.75bp}%
  \parbox[t]{\dimexpr\linewidth-31.8bp}{\raggedright #3}\par}
\newcommand\contactgap{\vspace{7.9bp}}

\newcommand\educationentry[3]{%
  {\fontsize{11.59bp}{15.9bp}\selectfont #1\par}%
  \vspace{3.6bp}%
  {\bfseries\ul{#2}\par}%
  \vspace{5.8bp}%
  {\fontsize{7.7bp}{10bp}\selectfont #3\par}}

\newcommand\skillline[2]{{\bfseries #1} #2\par}

\newcommand\workentry[2]{%
  \par
  {\leftskip=20.9bp \rightskip=-11bp plus 1fil
    \noindent\llap{\makebox[20.9bp][l]{\tikz[overlay,baseline=0]{%
      \fill[bark] (6.25bp,5.4bp) ellipse (5.45bp and 4.75bp);
      \draw[bark,line width=0.75bp] (6.2bp,4bp) -- (6.2bp,-12.2bp);}}}%
    {\fontsize{11.59bp}{14.8bp}\selectfont #1\par}
    {\fontsize{8.7bp}{12bp}\selectfont #2\par}}%
  \vspace{3.6bp}}

\newlist{bullets}{itemize}{1}
\setlist[bullets]{
  label={\tikz[baseline=-2.67bp]\fill (0,0) circle (1.35bp);},
  leftmargin=14.4bp, labelwidth=10.3bp, labelsep=0pt, align=left,
  topsep=0pt, partopsep=0pt, itemsep=0pt, parsep=0pt,
  before={\fontsize{8bp}{14bp}\selectfont}}
`

function template10(values: FormValues) {
  const [side, main] = splitColumns(values.sections, SIDEBAR)
  const { name, summary, image } = values.basics ?? {}
  const block = [
    name && r`{\displayfont\fontsize{24bp}{28bp}\selectfont ${name}\par}`,
    name && summary && r`\vspace{8bp}`,
    summary && r`${summary}\par`
  ]
    .filter(Boolean)
    .join('\n')
  const header = image
    ? r`\photoheader{${block}}`
    : block && r`${block}\vspace{24bp}`

  return [
    PREAMBLE,
    r`\begin{document}`,
    image ? r`\photocorner` : '',
    r`\begin{paracol}{2}`,
    image ? r`\vspace*{246bp}` : '',
    renderSections(side, renderers, values, r`\sidegap`),
    r`\switchcolumn`,
    header,
    renderSections(main, renderers, values, r`\maingap`),
    r`\end{paracol}`,
    r`\end{document}`
  ].join('\n')
}

export default template10
