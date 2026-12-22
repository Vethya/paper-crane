import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { withForm } from '@/stories/fixtures/FormFixture'
import { dragFirstItemToThird, withItems } from '@/stories/sortableDrag'
import { EducationSection } from './EducationSection'

const meta = {
  component: EducationSection,
  tags: ['autodocs'],
  decorators: [withForm]
} satisfies Meta<typeof EducationSection>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = {}
export const Empty: Story = { parameters: { empty: true } }

// Dragging the first item's grip past the other two moves it to the end.
export const DragToReorder: Story = {
  decorators: withItems(
    'education',
    ['Alpha', 'Beta', 'Gamma'].map((name) => ({
      institution: name,
      area: 'Computer Science'
    }))
  ),
  play: dragFirstItemToThird
}
