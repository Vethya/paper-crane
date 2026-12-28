import { TEMPLATES } from '@/lib/templates/constants'
import type { Work } from '@/types'

export const navItems = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#ai', label: 'AI' },
  { href: '#components', label: 'Components' },
  { href: '#ats', label: 'Hiring filters' },
  { href: '#designs', label: 'Designs' }
]

// Unedited `pdftotext -layout` output from the PDF shown beside it, cut off
// after the Skills section.
export const atsExtractedText = `                                        Elena García
             Portland, OR · elena.garcia@example.com · +1 202-555-0147 · https://elena.example.com

Experience
  Cedar & Finch Labs
  Senior Software Engineer, Portland, OR                                                 Jan 2022 - Present
     • Built an approvals workflow that cut processing time by 35%.
     • Led API delivery for 12 teams with 99.9% availability.
     • Mentored four engineers, two of them now team leads.

  Harbor Analytics
  Software Engineer, Seattle, WA                                                        Jun 2018 - Dec 2021
     • Automated financial reporting and removed 20 hours of manual work a week.
     • Shipped a self-service dashboard used by 400 analysts.

Skills
  Engineering: TypeScript, Python, SQL, CI
  Delivery: API design, Testing, Mentoring`

// The widths differ because some designs use A4 paper and others US Letter.
// The order puts designs that look different next to each other.
const A4_DESIGNS = [1, 10, 11, 12, 13, 14]
const FIRST_DESIGNS = [1, 12, 11, 4, 14, 9, 13, 7, 10, 6]

export const designs = [
  ...FIRST_DESIGNS,
  ...TEMPLATES.filter((id) => !FIRST_DESIGNS.includes(id))
].map((id) => ({
  id,
  src: `/landing/design-${id}.webp`,
  width: 900,
  height: A4_DESIGNS.includes(id) ? 1272 : 1164
}))

// The made-up jobs in the components demo.
export const newJob = {
  company: 'Juniper Street Studio',
  position: 'Frontend Developer',
  location: 'Remote',
  startDate: 'Jan 2017',
  endDate: 'May 2018',
  highlights: ['Rebuilt a booking site that now loads in under a second.']
} satisfies Work

export const currentJobs = [
  {
    company: 'Cedar & Finch Labs',
    position: 'Senior Software Engineer',
    location: 'Portland, OR',
    startDate: 'Jan 2022',
    endDate: 'Present',
    highlights: ['Built an approvals workflow that cut processing time by 35%.']
  },
  {
    company: 'Harbor Analytics',
    position: 'Software Engineer',
    location: 'Seattle, WA',
    startDate: 'Jun 2018',
    endDate: 'Dec 2021',
    highlights: [
      'Automated financial reporting and removed 20 hours of manual work a week.'
    ]
  }
] satisfies Work[]

export const savedJobs = [
  newJob,
  {
    company: 'Cascadia University',
    position: 'Teaching Assistant',
    location: 'Seattle, WA',
    startDate: 'Sep 2016',
    endDate: 'Dec 2017',
    highlights: ['Ran weekly programming labs for 60 students.']
  },
  ...currentJobs
]
