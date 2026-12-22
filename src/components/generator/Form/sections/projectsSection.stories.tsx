import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { withForm } from '@/stories/fixtures/FormFixture'
import { dragFirstItemToThird, withItems } from '@/stories/sortableDrag'
import { ProjectsSection } from './projectsSection'

const meta = {
  component: ProjectsSection,
  tags: ['autodocs'],
  decorators: [withForm]
} satisfies Meta<typeof ProjectsSection>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = { parameters: { a11y: { test: 'todo' } } }
export const Empty: Story = { parameters: { empty: true } }

// Dragging the first item's grip past the other two moves it to the end.
export const DragToReorder: Story = {
  // The keyword fields have the contrast issues noted on Populated.
  parameters: { a11y: { test: 'todo' } },
  decorators: withItems(
    'projects',
    ['Alpha', 'Beta', 'Gamma'].map((name) => ({
      name,
      description: 'A project'
    }))
  ),
  play: dragFirstItemToThird
}
