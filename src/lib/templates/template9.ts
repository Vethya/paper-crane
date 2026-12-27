import { stripIndent, source } from './tags'
import { WHITESPACE } from './constants'
import type { FormValues, Generator } from '../../types'
import { href } from './escape'

const generator: Generator = {
  profileSection(basics) {
    if (!basics) {
      return ''
    }

    const { name, email, phone, location = {}, website, summary } = basics
    const websiteLine = website ? href(website) : ''

    const info = [email, phone, location.address, websiteLine]
      .filter(Boolean)
      .join(' | ')

    return stripIndent`
      \\MyName{${name || ''}}
      \\bigskip
      {\\small \\hfill ${info || ''}}
      ${summary ? `\\par\\bigskip\\noindent ${summary}\\par` : ''}
    `
  },

  educationSection(education, heading) {
    if (!education) {
      return ''
    }

    const lastSchoolIndex = education.length - 1

    return source`
      %%% Education
      %%% ------------------------------------------------------------
      \\NewPart{${heading || 'Education'}}{}
      ${education.map((school, i) => {
        const {
          institution = '',
          studyType,
          area = '',
          score = '',
          location = '',
          startDate = '',
          endDate = ''
        } = school

        let degreeLine = ''
        let nameLine = ''

        if (studyType && area) {
          degreeLine = `${studyType} ${area}`
        } else if (studyType || area) {
          degreeLine = studyType || area
        }

        let dateRange = ''

        if (startDate && endDate) {
          dateRange = `${startDate} - ${endDate}`
        } else if (startDate) {
          dateRange = `${startDate} - Present`
        } else {
          dateRange = endDate
        }

        if (institution && location) {
          nameLine += `${institution}, ${location}`
        } else if (institution || location) {
          nameLine = institution || location
        }

        if (score) {
          nameLine += ` ${score}`
        }

        return stripIndent`
          \\EducationEntry
            {${degreeLine}}
            {${dateRange || ''}}
            {${nameLine}}
            {}
            ${i < lastSchoolIndex ? '\\sepspace' : ''}
        `
      })}
    `
  },

  workSection(work, heading) {
    if (!work) {
      return ''
    }

    const lastJobIndex = work.length - 1

    return source`
      %%% Work experience
      %%% ------------------------------------------------------------

      \\NewPart{${heading || 'Experience'}}{}

      ${work.map((job, i) => {
        const {
          company,
          position,
          location,
          startDate,
          endDate = '',
          highlights
        } = job

        const nameLine = [company, location].filter(Boolean).join(', ')
        let dateRange = ''
        let dutyLines = ''

        if (startDate && endDate) {
          dateRange = `${startDate} - ${endDate}`
        } else if (startDate) {
          dateRange = `${startDate} - Present`
        } else {
          dateRange = endDate
        }

        if (highlights?.some(Boolean)) {
          dutyLines = source`
            \\begin{itemize} \\itemsep -1pt
              ${highlights.map((duty) => `\\item {} ${duty}`)}
            \\end{itemize}
          `
        }

        return stripIndent`
          \\WorkEntry
            {${position || ''}}
            {${dateRange || ''}}
            {${nameLine}}
            {${dutyLines}}
            ${i < lastJobIndex ? '\\sepspace' : ''}
        `
      })}
    `
  },

  skillsSection(skills, heading) {
    if (!skills) {
      return ''
    }

    return source`
      %%% Skills
      %%% ------------------------------------------------------------
      \\NewPart{${heading || 'Skills'}}{}
      ${skills.map((skill) => {
        const { name, keywords = [] } = skill
        return `\\SkillsEntry{${name || ''}}{${keywords.join(', ')}}`
      })}
    `
  },

  projectsSection(projects, heading) {
    if (!projects) {
      return ''
    }

    const lastProjectIndex = projects.length - 1

    return source`
      %%% Projects
      %%% ------------------------------------------------------------
      \\NewPart{${heading || 'Projects'}}{}

      ${projects.map((project, i) => {
        const { name, description, keywords = [], url } = project
        const urlLine = url ? href(url) : ''

        return stripIndent`
          \\ProjectEntry{${name || ''}}{${urlLine || ''}}
          {${keywords.join(', ')}}
          {${description || ''}}
          ${i < lastProjectIndex ? '\\sepspace' : ''}
        `
      })}
    `
  },

  awardsSection(awards, heading) {
    if (!awards) {
      return ''
    }

    const lastAwardIndex = awards.length - 1

    return source`
      %%% Awards
      %%% ------------------------------------------------------------
      \\NewPart{${heading || 'Awards'}}{}

      ${awards.map((award, i) => {
        const { title, summary, date, awarder } = award

        return stripIndent`
          \\AwardEntry{${title || ''}}{${awarder || ''}}
          {${date || ''}}
          {${summary || ''}}
          ${i < lastAwardIndex ? '\\sepspace' : ''}
        `
      })}
    `
  },

  resumeHeader() {
    return stripIndent`
      % Your new CV
      % Author: Frits Wenneker
      % Source: http://www.howtotex.com/
      % Feel free to distribute this template, but please keep the referral to HowToTeX.com.
      \\usepackage[english]{babel}
      \\usepackage[utf8]{inputenc}
      \\usepackage[T1]{fontenc}
      % Map accented glyphs to precomposed Unicode characters for PDF text.
      \\input{glyphtounicode}
      \\pdfgentounicode=1
      \\usepackage{lmodern}
      \\usepackage[protrusion=true,expansion=true]{microtype}
      \\usepackage[svgnames]{xcolor}  % Colours by their 'svgnames'
      \\usepackage[margin=0.75in]{geometry}
        \\textheight=700px
      \\usepackage{url}
      \\usepackage{lmodern} % Allow arbitrary font sizes
      \\usepackage{textcomp}
      \\usepackage[hidelinks]{hyperref}

      %% Define a new 'modern' style for the url package that will use a smaller font.
      \\makeatletter
      \\def\\url@modernstyle{
        \\@ifundefined{selectfont}{\\def\\UrlFont{\\sf}}{\\def\\UrlFont{}}}
      \\makeatother
      \\urlstyle{modern} %% And use the newly defined style.

      \\frenchspacing              % Better looking spacings after periods
      \\pagestyle{empty}           % No pagenumbers/headers/footers

      \\renewcommand{\\familydefault}{\\sfdefault}

      %%% Custom sectioning (sectsty package)
      %%% ------------------------------------------------------------
      \\usepackage{sectsty}

      \\sectionfont{                 % Change font of \\section command
        \\usefont{T1}{phv}{b}{n}%   % Helvetica Bold font
        \\sectionrule{0pt}{0pt}{-5pt}{3pt}}

      %%% Macros
      %%% ------------------------------------------------------------
      \\newlength{\\spacebox}
      \\newlength{\\datebox}
      \\settowidth{\\spacebox}{8888888888}      % Box to align text
      \\newcommand{\\sepspace}{\\vspace*{1em}}   % Vertical space macro

      \\newcommand{\\MyName}[1]{ % Name
          \\Huge \\usefont{T1}{phv}{b}{n} \\hfill #1
          \\par \\normalsize \\normalfont}

      \\newcommand{\\MySlogan}[1]{ % Slogan (optional)
          \\large \\usefont{OT1}{phv}{m}{n}\\hfill \\textit{#1}
          \\par \\normalsize \\normalfont}

      \\newcommand{\\NewPart}[2]{\\section*{\\uppercase{#1}}}

      \\newcommand{\\PersonalEntry}[2]{
          \\noindent\\hangindent=2em\\hangafter=0 % Indentation
          \\parbox{\\spacebox}{                  % Box to align text
          \\textit{#1}}                      % Entry name (birth, address, etc.)
          \\hspace{1.5em} #2 \\par}              % Entry value

      \\newcommand{\\SkillsEntry}[2]{                % Same as \\PersonalEntry
          \\noindent\\hangindent=2em\\hangafter=0 % Indentation
          \\textit{#1}\\enspace #2 \\par}

      \\newcommand{\\AwardsEntry}[2]{                % Same as \\PersonalEntry
          \\noindent\\hangindent=2em\\hangafter=0 % Indentation
          \\parbox{\\spacebox}{                  % Box to align text
          \\textit{#1}}                    % Entry name (birth, address, etc.)
          \\hspace{1.5em} #2 \\par}              % Entry value

      \\newcommand{\\EducationEntry}[4]{
          \\settowidth{\\datebox}{#2}
          \\noindent \\parbox[t]{\\dimexpr\\linewidth-\\datebox-2\\fboxsep-1em\\relax}{\\textbf{#1}} \\hfill
          \\colorbox{Black}{\\mbox{\\color{White}#2}} \\par  % Duration
          \\noindent \\textit{#3} \\par        % School
          \\noindent\\hangindent=2em\\hangafter=0 \\small #4 % Description
          \\normalsize \\par}

      \\newcommand{\\WorkEntry}[4]{       % Same as \\EducationEntry
          \\noindent \\textbf{#1} \\hfill      % Jobname
          \\colorbox{Black}{%
            \\parbox{9em}{%
            \\hfill\\color{White}#2}} \\par   % Duration
              \\noindent \\textit{#3} \\par        % Company
          \\noindent\\hangindent=2em\\hangafter=0 \\small #4 % Description
          \\normalsize \\par}

      \\newcommand{\\ProjectEntry}[4]{         % Similar to \\EducationEntry
          \\noindent \\textbf{#1} \\noindent \\textit{#3} \\hfill {#2} \\par
          \\noindent \\small #4 % Description
          \\normalsize \\par}

      \\newcommand{\\AwardEntry}[4]{         % Similar to \\EducationEntry
          \\noindent \\textbf{#1} \\noindent \\textit{#3} \\hfill {#2} \\par
          \\noindent \\small #4 % Description
          \\normalsize \\par}
    `
  }
}

function template9(values: FormValues) {
  const { headings = {} } = values

  return stripIndent`
    \\documentclass[fontsize=11pt]{article}
    ${generator.resumeHeader()}
    \\begin{document}
    ${values.sections
      .map((section) => {
        switch (section) {
          case 'profile':
            return generator.profileSection(values.basics)

          case 'education':
            return generator.educationSection(
              values.education,
              headings.education
            )

          case 'work':
            return generator.workSection(values.work, headings.work)

          case 'skills':
            return generator.skillsSection(values.skills, headings.skills)

          case 'projects':
            return generator.projectsSection(values.projects, headings.projects)

          case 'awards':
            return generator.awardsSection(values.awards, headings.awards)

          default:
            return ''
        }
      })
      .join('\n')}
    ${WHITESPACE}
    \\end{document}
  `
}

export default template9
