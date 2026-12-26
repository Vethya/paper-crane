import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { withForm } from '@/stories/fixtures/FormFixture'
import Keywords from './Keywords'

const meta = {
  component: Keywords,
  tags: ['autodocs'],
  parameters: { a11y: { test: 'todo' } },
  decorators: [withForm],
  args: {
    name: 'skills.0.keywords',
    label: 'Technologies',
    placeholder: 'TypeScript'
  }
} satisfies Meta<typeof Keywords>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = {}
export const Empty: Story = { parameters: { empty: true } }

// Double-click a chip to edit it in place without moving the other chips.
// The edit ring is a 1px inset box-shadow on the chip.
const hasRing = (element: Element) =>
  getComputedStyle(element).boxShadow.includes('1px inset')

export const EditInPlace: Story = {
  play: async ({ canvas, userEvent }) => {
    const chip = canvas.getByRole('button', { name: 'TypeScript' })
    const box = chip.parentElement!
    const before = box.getBoundingClientRect()
    await userEvent.dblClick(chip)
    const input = canvas.getByRole('textbox', { name: 'Edit TypeScript' })
    await waitFor(() => expect(input).toHaveFocus())
    const editing = box.getBoundingClientRect()
    await expect(editing.height).toBe(before.height)
    await expect(Math.abs(editing.width - before.width)).toBeLessThanOrEqual(1)
    await expect(hasRing(box)).toBe(true)
    await userEvent.keyboard('{Control>}a{/Control}TypeScript 5{Enter}')
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'TypeScript 5' })).toHaveFocus()
    )
    // Enter ends edit mode, so the ring goes away even though the chip keeps focus.
    await expect(
      hasRing(
        canvas.getByRole('button', { name: 'TypeScript 5' }).parentElement!
      )
    ).toBe(false)
    // Escape cancels and keeps the old value.
    await userEvent.keyboard('{F2}React Native{Escape}')
    await expect(
      canvas.getByRole('button', { name: 'TypeScript 5' })
    ).toBeVisible()
  }
}

export const AddKeywords: Story = {
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Technologies' })
    await userEvent.type(input, 'Rust{Enter}')
    await expect(canvas.getByRole('button', { name: 'Rust' })).toBeVisible()
    await expect(input).toHaveFocus()
    // Leaving the field keeps what was typed.
    await userEvent.type(input, 'Zig')
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Zig' })).toBeVisible()
    await expect(input).toHaveValue('')
  }
}
