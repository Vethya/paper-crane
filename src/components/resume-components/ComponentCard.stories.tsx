import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, within } from 'storybook/test'
import { workComponent } from '@/stories/fixtures/resume'
import { ComponentCard } from './ComponentCard'

const meta = {
  component: ComponentCard,
  tags: ['autodocs'],
  parameters: { a11y: { test: 'todo' } },
  args: {
    component: workComponent,
    mode: 'library',
    onOpen: fn(),
    onEdit: fn(),
    onDelete: fn(),
    onAdd: fn()
  }
} satisfies Meta<typeof ComponentCard>
export default meta
type Story = StoryObj<typeof meta>

export const Library: Story = {}
export const Panel: Story = { args: { mode: 'panel' } }
export const Highlighted: Story = { args: { mode: 'panel', highlighted: true } }
export const Empty: Story = {
  args: { component: { ...workComponent, content: { highlights: [] } } }
}

export const EditFromMenu: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Actions for/ }))
    await userEvent.click(
      await within(document.body).findByRole('menuitem', { name: 'Edit' })
    )
    await expect(args.onEdit).toHaveBeenCalledOnce()
    // The menu sits inside the card, but using it must not open the card.
    await expect(args.onOpen).not.toHaveBeenCalled()
    await userEvent.click(await canvas.findByRole('button', { name: /^Open/ }))
    await expect(args.onOpen).toHaveBeenCalledOnce()
  }
}
