import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { FormFixture, withForm } from '@/stories/fixtures/FormFixture'
import { fullResume, workComponent } from '@/stories/fixtures/resume'
import { dragBy } from '@/stories/sortableDrag'
import { ComponentsPanel } from '../../ComponentsPanel'
import { WorkSection } from './WorkSection'

const meta = {
  component: WorkSection,
  tags: ['autodocs'],
  decorators: [withForm]
} satisfies Meta<typeof WorkSection>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = { parameters: { a11y: { test: 'todo' } } }
export const Empty: Story = { parameters: { empty: true } }

const company = (name: string) => ({ ...workComponent.content, company: name })

// Three jobs, so a drag has rows to pass.
const withThreeJobs: Story['decorators'] = [
  (Story) => (
    <FormFixture
      values={{
        ...fullResume,
        work: [company('Alpha'), company('Beta'), company('Gamma')]
      }}
    >
      <Story />
    </FormFixture>
  )
]

const companies = (root: HTMLElement) =>
  Array.from(
    root.querySelectorAll('button[aria-expanded]:not([aria-label])')
  ).map((button) => button.querySelector('span span')?.textContent)

const grips = (root: HTMLElement) =>
  root.querySelectorAll<HTMLElement>('[aria-label="Drag to reorder"]')

// Dragging the first job's grip down past two jobs moves it to the end.
export const DragToReorder: Story = {
  // The job fields have the contrast issues noted on Populated.
  parameters: { a11y: { test: 'todo' } },
  decorators: withThreeJobs,
  play: async ({ canvasElement, userEvent, canvas }) => {
    // Collapse the open job so all rows are the same height.
    await userEvent.click(canvas.getAllByLabelText('Collapse item')[0])
    await expect(companies(canvasElement)).toEqual(['Alpha', 'Beta', 'Gamma'])
    const [first, , third] = grips(canvasElement)
    const distance =
      third.getBoundingClientRect().top - first.getBoundingClientRect().top
    await dragBy(first, distance + 20)
    await waitFor(() =>
      expect(companies(canvasElement)).toEqual(['Beta', 'Gamma', 'Alpha'])
    )
  }
}

// Dropping a job on the Components panel's "Drop here to save as component"
// saves it as a component and leaves the job list as it was.
export const DropOnComponentsPanel: Story = {
  // The job fields have the contrast issues noted on Populated.
  parameters: { a11y: { test: 'todo' } },
  decorators: withThreeJobs,
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ flex: 1 }}>
        <WorkSection />
      </div>
      <div style={{ width: 340, height: 640 }}>
        <ComponentsPanel
          activeType="work"
          onActiveTypeChange={fn()}
          onClose={fn()}
        />
      </div>
    </div>
  ),
  play: async ({ canvasElement, canvas }) => {
    const saved: unknown[] = []
    const fetch = globalThis.fetch
    globalThis.fetch = (input, init) => {
      if (String(input).endsWith('/api/components') && init?.method === 'POST')
        saved.push(JSON.parse(String(init.body)))
      return fetch(input, init)
    }
    try {
      await canvas.findByRole('heading', { name: 'Components' })
      const zone = canvasElement.querySelector('[data-form-item-drop]')!
      const [first] = grips(canvasElement)
      const to = zone.getBoundingClientRect()
      const from = first.getBoundingClientRect()
      await dragBy(
        first,
        to.top + to.height / 2 - from.top,
        to.left + to.width / 2 - from.left
      )
      await waitFor(() =>
        expect(saved).toEqual([{ type: 'work', content: company('Alpha') }])
      )
      await expect(companies(canvasElement)).toEqual(['Alpha', 'Beta', 'Gamma'])
      await expect(
        canvas.queryByText('Drop here to save as component')
      ).toBeNull()
    } finally {
      globalThis.fetch = fetch
    }
  }
}
