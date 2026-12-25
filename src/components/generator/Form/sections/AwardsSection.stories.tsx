import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { withForm } from '@/stories/fixtures/FormFixture'
import { dragFirstItemToThird, withItems } from '@/stories/sortableDrag'
import { AwardSection } from './AwardsSection'

const meta = {
  component: AwardSection,
  tags: ['autodocs'],
  decorators: [withForm]
} satisfies Meta<typeof AwardSection>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = {}
export const Empty: Story = { parameters: { empty: true } }

// Dragging the first item's grip past the other two moves it to the end.
export const DragToReorder: Story = {
  decorators: withItems(
    'awards',
    ['Alpha', 'Beta', 'Gamma'].map((name) => ({ title: name, date: '2024' }))
  ),
  play: dragFirstItemToThird
}
