import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { dragBy } from '@/stories/sortableDrag'
import { FormFixture, withForm } from '@/stories/fixtures/FormFixture'
import { fullResume, workComponent } from '@/stories/fixtures/resume'
import Highlights from './Highlights'

const meta = {
  component: Highlights,
  tags: ['autodocs'],
  parameters: { a11y: { test: 'todo' } },
  decorators: [withForm],
  args: {
    name: 'work.0.highlights',
    label: 'Achievements',
    placeholder: 'Reduced load time by 38%'
  }
} satisfies Meta<typeof Highlights>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = {}
export const Empty: Story = { parameters: { empty: true } }

const texts = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('textarea'), (field) => field.value)

export const DragToReorder: Story = {
  decorators: [
    (Story) => (
      <FormFixture
        values={{
          ...fullResume,
          work: [{ ...workComponent.content, highlights: ['One', 'Two'] }]
        }}
      >
        <Story />
      </FormFixture>
    )
  ],
  play: async ({ canvas, canvasElement }) => {
    const a = canvas.getByRole('button', { name: 'Reorder achievements 1' })
    const b = canvas.getByRole('button', { name: 'Reorder achievements 2' })
    await dragBy(
      a,
      b.getBoundingClientRect().top - a.getBoundingClientRect().top + 12
    )
    await waitFor(() => expect(texts(canvasElement)).toEqual(['Two', 'One']))
  }
}

export const AddHighlight: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const before = texts(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Add highlight' }))
    // The new row takes the focus, ready to type in.
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll('textarea')[before.length]
      ).toHaveFocus()
    )
    await userEvent.keyboard('Shipped it')
    await expect(texts(canvasElement)).toEqual([...before, 'Shipped it'])
  }
}
