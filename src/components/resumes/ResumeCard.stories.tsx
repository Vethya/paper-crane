import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, within } from 'storybook/test'
import { TEMPLATES } from '@/lib/templates/constants'
import { Toaster, toast } from '@/components/ui/sonner'
import { ResumeCard } from './ResumeCard'

const meta = {
  component: ResumeCard,
  tags: ['autodocs'],
  parameters: { a11y: { test: 'todo' } },
  args: {
    id: 'jordan',
    title: 'Senior Frontend Engineer',
    updatedAt: '2025-06-12T12:00:00Z',
    preview: {
      template: 1,
      name: 'Jordan Diaz',
      contact: 'jordan@example.com · Seattle, WA',
      sections: [
        { id: 'projects', heading: 'Projects', text: 'Trail Map · Recipe Box' },
        {
          id: 'skills',
          heading: 'Skills',
          text: 'React, Next.js, TypeScript, Tailwind CSS'
        }
      ]
    },
    onDelete: fn()
  },
  beforeEach: () => {
    const original = globalThis.fetch
    globalThis.fetch = async () => new Response(null, { status: 204 })
    return () => {
      globalThis.fetch = original
    }
  }
} satisfies Meta<typeof ResumeCard>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Tagged: Story = { args: { tags: ['Frontend', 'Remote'] } }
export const ManyTags: Story = {
  args: {
    tags: ['Frontend', 'Remote', 'Enterprise software', 'Senior', 'Startup'],
    tagMap: {
      Frontend: { _id: '1', name: 'Frontend', color: 'blue' },
      Remote: { _id: '2', name: 'Remote', color: 'purple' },
      Senior: { _id: '3', name: 'Senior', color: 'pink' }
    }
  },
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    )
  ],
  play: async ({ canvas, userEvent }) => {
    // The strip is decoration. The link itself names every tag.
    await expect(
      canvas.getByRole('link', { name: /Senior, Startup$/ })
    ).toBeVisible()
    await userEvent.hover(canvas.getByRole('article'))
    await expect(canvas.getByText('+2')).toBeInTheDocument()
  }
}
export const LongTitle: Story = {
  args: {
    title:
      'Senior Frontend Platform Engineer | Design Systems and Developer Experience | Northstar Labs'
  }
}

// A name with no spaces, like a file name, has no place to wrap.
const UNBROKEN =
  'Sopheakvethya_Syna_Software_Engineer_PintsAI_Application_Final_Version_2026'

// Every element must end at or before the right edge of its box.
async function expectInside(elements: Element[], box: Element) {
  const right = box.getBoundingClientRect().right
  for (const element of elements)
    await expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(
      right + 0.5
    )
}

// The card sits in a narrow grid column, as on the resumes page.
export const LongUnbrokenTitle: Story = {
  args: { title: UNBROKEN },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    )
  ],
  play: async ({ canvas }) => {
    const card = canvas.getByRole('article')
    await expectInside(
      [
        canvas.getByText(UNBROKEN),
        canvas.getByRole('button', { name: `Actions for ${UNBROKEN}` })
      ],
      card
    )
  }
}

export const LongUnbrokenTitleDelete: Story = {
  args: { title: UNBROKEN },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: `Actions for ${UNBROKEN}` })
    )
    const body = within(document.body)
    await userEvent.click(await body.findByRole('menuitem', { name: 'Delete' }))
    const dialog = await body.findByRole('dialog')
    const inDialog = within(dialog)
    await expectInside(
      [
        inDialog.getByText(/will be permanently deleted/),
        inDialog.getByRole('button', { name: 'Cancel' }),
        inDialog.getByRole('button', { name: 'Delete' })
      ],
      dialog
    )
  }
}

// The preview shows the real name, projects, and skills, and screen readers skip it:
// the card's link text is the title.
export const WithPreview: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByText('Jordan Diaz')
    await expect(name.closest('[aria-hidden="true"]')).not.toBeNull()
    await expect(canvas.getByText('Trail Map · Recipe Box')).toBeInTheDocument()
    await expect(canvas.getByRole('link')).toHaveAccessibleName(
      /Senior Frontend Engineer/
    )
  }
}

// A new resume with no name or sections still shows a blank page.
export const EmptyPreview: Story = {
  args: { preview: { template: 1, sections: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Jordan Diaz')).toBeNull()
  }
}

// Each card has the look of its template. The text is long enough to fill every
// line, and no line may be cut by the bottom edge of the page.
export const AllTemplates: Story = {
  render: (args) => (
    <div className="grid grid-cols-[repeat(3,20rem)] gap-4">
      {TEMPLATES.map((template) => (
        <ResumeCard
          {...args}
          key={template}
          id={String(template)}
          title={`Template ${template}`}
          preview={{
            template,
            name: 'Dara Sovann',
            contact: 'dara.sovann@example.com · Phnom Penh',
            sections: [
              {
                id: 'projects',
                heading: 'Projects',
                text: 'Hotel Booking Platform · Inventory Tracker · Realtime Chat Server · Expense Splitter · Personal Portfolio Website'
              },
              {
                id: 'skills',
                heading: 'Skills',
                text: 'TypeScript, React, Next.js, Node.js, PostgreSQL, MongoDB, Docker, AWS, Tailwind CSS, GraphQL, Python, FastAPI'
              }
            ]
          }}
        />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const card of canvas.getAllByRole('article')) {
      const paper = card.querySelector('[aria-hidden="true"]')!
      const bottom = paper.getBoundingClientRect().bottom
      for (const text of paper.querySelectorAll('p'))
        await expect(text.getBoundingClientRect().bottom).toBeLessThanOrEqual(
          bottom
        )
    }
  }
}

const duplicateRequests: string[] = []

// Duplicate asks the server for a copy, then shows that it worked.
export const Duplicate: Story = {
  decorators: [
    (Story) => (
      <>
        <Story />
        <Toaster />
      </>
    )
  ],
  beforeEach: () => {
    duplicateRequests.length = 0
    const original = globalThis.fetch
    globalThis.fetch = async (input, init) => {
      duplicateRequests.push(`${init?.method ?? 'GET'} ${String(input)}`)
      return Response.json({ _id: 'copy', title: 'Copy' }, { status: 201 })
    }
    return () => {
      globalThis.fetch = original
      toast.dismiss()
    }
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', {
        name: 'Actions for Senior Frontend Engineer'
      })
    )
    const body = within(document.body)
    await userEvent.click(
      await body.findByRole('menuitem', { name: 'Duplicate' })
    )
    await expect(
      await body.findByText('Resume duplicated.')
    ).toBeInTheDocument()
    await expect(duplicateRequests).toContain(
      'POST /api/resumes/jordan/duplicate'
    )
  }
}
