import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { FormFixture, withForm } from '@/stories/fixtures/FormFixture'
import { fullResume, workComponent } from '@/stories/fixtures/resume'
import { dragBy } from '@/stories/sortableDrag'
import { FORM_ITEM_DROP, type FormItemDropDetail } from '@/lib/formItemDrop'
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

// A drop on a save target, like the Components panel's "Drop here to save as
// component", hands it the job and leaves the order as it was.
export const DropOnSaveTarget: Story = {
  // The job fields have the contrast issues noted on Populated.
  parameters: { a11y: { test: 'todo' } },
  decorators: [
    ...withThreeJobs,
    (Story) => (
      <div style={{ display: 'flex', gap: 24 }}>
        <div style={{ flex: 1 }}>
          <Story />
        </div>
        <div
          data-form-item-drop
          data-testid="save-target"
          style={{ width: 160, height: 400 }}
        />
      </div>
    )
  ],
  play: async ({ canvasElement, canvas }) => {
    const target = canvas.getByTestId('save-target')
    const dropped: FormItemDropDetail[] = []
    target.addEventListener(FORM_ITEM_DROP, (event) =>
      dropped.push((event as CustomEvent<FormItemDropDetail>).detail)
    )
    const [first] = grips(canvasElement)
    const box = target.getBoundingClientRect()
    const grip = first.getBoundingClientRect()
    await dragBy(
      first,
      box.top + 60 - grip.top,
      box.left + box.width / 2 - grip.left
    )
    await waitFor(() => expect(dropped).toHaveLength(1))
    await expect(dropped[0]).toEqual({
      type: 'work',
      content: company('Alpha')
    })
    await expect(companies(canvasElement)).toEqual(['Alpha', 'Beta', 'Gamma'])
  }
}
