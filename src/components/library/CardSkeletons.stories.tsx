import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { ResumeCard } from '@/components/resumes/ResumeCard'
import type { ResumePreview } from '@/lib/resumePreview'
import { CardSkeletons } from './CardSkeletons'

const meta = {
  title: 'Library/CardSkeletons',
  component: CardSkeletons
} satisfies Meta<typeof CardSkeletons>

export default meta
type Story = StoryObj<typeof meta>

export const Components: Story = { args: { label: 'Loading components' } }

// One person's copies for different jobs: same header, different work.
const PERSON = {
  name: 'Jordan Diaz',
  contact: 'jordan@example.com · Seattle, WA'
}
const CARDS: { title: string; sections: ResumePreview['sections'] }[] = [
  {
    title: 'Frontend Engineer',
    sections: [
      { id: 'projects', heading: 'Projects', text: 'Trail Map · Recipe Box' },
      {
        id: 'skills',
        heading: 'Technical Skills',
        text: 'React, Next.js, Tailwind CSS, Flutter, TypeScript, JavaScript, Python, Node.js, REST APIs'
      }
    ]
  },
  {
    title: 'Backend Engineer',
    sections: [
      {
        id: 'projects',
        heading: 'Projects',
        text: 'Clinic Records (Client Project) · Study Planner · Habit Streak API'
      },
      {
        id: 'skills',
        heading: 'Skills',
        text: 'Java, Python, SQL, Spring Boot, Spring Security, FastAPI, PostgreSQL, Docker'
      }
    ]
  },
  {
    title: 'First Job, No Projects',
    sections: [
      {
        id: 'work',
        heading: 'Work Experience',
        text: 'Support Engineer · Teaching Assistant'
      },
      { id: 'skills', heading: 'Skills', text: 'Python, SQL, Excel' }
    ]
  },
  { title: 'New Resume', sections: [] }
]

// The loading cards sit above the real ones, and both must be the same
// height, so the page does not move when the resumes load.
export const Resumes: Story = {
  args: { label: 'Loading resumes', preview: true },
  render: (args) => (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <CardSkeletons {...args} />
      <div
        data-testid="cards"
        className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4"
      >
        {CARDS.map(({ title, sections }) => (
          <ResumeCard
            key={title}
            id={title}
            title={title}
            updatedAt="2025-06-12T12:00:00Z"
            preview={{
              template: 1,
              ...(sections.length ? PERSON : {}),
              sections
            }}
          />
        ))}
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const skeleton = canvas.getByRole('status').firstElementChild!
    const card = canvas.getByTestId('cards').firstElementChild!
    // Within 0.05px: browsers round fractional line heights.
    await expect(skeleton.getBoundingClientRect().height).toBeCloseTo(
      card.getBoundingClientRect().height,
      1
    )
  }
}
