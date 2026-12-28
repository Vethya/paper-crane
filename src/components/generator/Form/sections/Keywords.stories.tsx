import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState, type ComponentProps } from 'react'
import { useFormContext } from 'react-hook-form'
import { expect, waitFor } from 'storybook/test'
import { withForm } from '@/stories/fixtures/FormFixture'
import { dragBy, withItems } from '@/stories/sortableDrag'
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
    // The chip zooms in when it appears.
    await Promise.all(box.getAnimations().map((zoom) => zoom.finished))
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

// The new chip can wrap onto a new line and move the buttons below. It waits
// for the click, but is there before the button acts on it.
export const ClickAfterTyping: Story = {
  render: (args) => <SaveBelow {...args} />,
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Technologies' })
    const save = canvas.getByRole('button', { name: 'Save' })
    await userEvent.type(input, 'Kubernetes')
    await userEvent.pointer({ keys: '[MouseLeft>]', target: save })
    await expect(input).not.toHaveFocus()
    await expect(
      canvas.queryByRole('button', { name: 'Kubernetes' })
    ).not.toBeInTheDocument()
    await userEvent.pointer({ keys: '[/MouseLeft]', target: save })
    await expect(canvas.getByRole('status')).toHaveTextContent('Kubernetes')
    await expect(
      canvas.getByRole('button', { name: 'Kubernetes' })
    ).toBeVisible()

    // A press released somewhere else adds it too.
    await userEvent.type(input, 'Helm')
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: save },
      { keys: '[/MouseLeft]', target: document.body }
    ])
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Helm' })).toBeVisible()
    )
  }
}

function SaveBelow(args: ComponentProps<typeof Keywords>) {
  const { getValues } = useFormContext()
  const [saved, setSaved] = useState('')
  return (
    <>
      <Keywords {...args} />
      <button
        type="button"
        onClick={() => setSaved(getValues(args.name).join(', '))}
      >
        Save
      </button>
      <output>{saved}</output>
    </>
  )
}

// Going to another window and back must not cut a word in half.
export const SwitchWindow: Story = {
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox', { name: 'Technologies' })
    await userEvent.type(input, 'Kuber')
    // The browser sends this blur while the field stays the active element.
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
    await userEvent.type(input, 'netes{Enter}')
    await expect(
      canvas.getByRole('button', { name: 'Kubernetes' })
    ).toBeVisible()
  }
}

// An AI edit or the API can leave a blank keyword. It gets no chip, and every
// button still acts on its own chip.
const blankSkill = [{ name: 'Tools', keywords: ['Git', '', 'Docker', 'Rust'] }]
const chips = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('[aria-label^="Remove "]'), (button) =>
    button.getAttribute('aria-label')!.replace('Remove ', '')
  )

export const BlankKeyword: Story = {
  decorators: withItems('skills', blankSkill),
  render: (args) => <SaveBelow {...args} />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(chips(canvasElement)).toEqual(['Git', 'Docker', 'Rust'])
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Docker' }))
    await expect(chips(canvasElement)).toEqual(['Git', 'Rust'])
    await userEvent.dblClick(canvas.getByRole('button', { name: 'Rust' }))
    await userEvent.keyboard('{Control>}a{/Control}Go{Enter}')
    await expect(chips(canvasElement)).toEqual(['Git', 'Go'])
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Go' })).toHaveFocus()
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(canvas.getByRole('status')).toHaveTextContent('Git, Go')
  }
}

const twoSkills = [
  { name: 'Tools', keywords: ['Git', 'Docker', 'Rust', 'Kubernetes', 'Go'] },
  { name: 'Data', keywords: ['SQL', 'Redis'] }
]

// Two lists in a narrow column, so the first one wraps.
export const Reorder: Story = {
  decorators: withItems('skills', twoSkills),
  render: (args) => (
    <div className="flex w-64 flex-col gap-16">
      <SaveBelow {...args} />
      <Keywords {...args} name="skills.1.keywords" label="Other skill" />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const chip = (name: string) => canvas.getByRole('button', { name })
    const drag = (from: string, to: string, offset = 0) => {
      const a = chip(from).getBoundingClientRect()
      const b = chip(to).getBoundingClientRect()
      return dragBy(
        chip(from),
        b.top - a.top,
        b.left + b.width / 2 - (a.left + a.width / 2) + offset
      )
    }
    const other = ['SQL', 'Redis']
    const settle = () =>
      waitFor(() => {
        const moving = canvasElement.querySelectorAll('[style*="translate"]')
        return expect(moving).toHaveLength(0)
      })

    // Across rows, by mouse. Past the last chip is the end of the list.
    await drag('Git', 'Go', 75)
    await settle()
    await expect(chips(canvasElement)).toEqual([
      ...['Docker', 'Rust', 'Kubernetes', 'Go', 'Git'],
      ...other
    ])

    // Over the other skill's chips nothing moves, in either list.
    const before = chips(canvasElement)
    await drag('Docker', 'Redis', 8)
    await settle()
    await expect(chips(canvasElement)).toEqual(before)
    await drag('SQL', 'Rust', 8)
    await settle()
    await expect(chips(canvasElement)).toEqual(before)

    // The arrow keys move it by one, and stop at the start.
    chip('Rust').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await waitFor(() => expect(chip('Rust')).toHaveFocus())
    await userEvent.keyboard('{ArrowLeft}')
    await expect(chips(canvasElement).slice(0, 2)).toEqual(['Rust', 'Docker'])

    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Rust, Docker, Kubernetes, Go, Git'
    )
  }
}
