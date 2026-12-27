import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState, type ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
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

// The form around the field, with what it would save and a way to leave and
// come back, as switching sections does.
function Rows({
  highlights,
  children
}: {
  highlights: string[]
  children: ReactNode
}) {
  return (
    <FormFixture
      values={{
        ...fullResume,
        work: [{ ...workComponent.content, highlights }]
      }}
    >
      <Reopen>{children}</Reopen>
    </FormFixture>
  )
}

function Reopen({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const { watch } = useFormContext()
  return (
    <>
      {open && children}
      <button type="button" onClick={() => setOpen(!open)}>
        Switch section
      </button>
      <output>{JSON.stringify(watch('work.0.highlights'))}</output>
    </>
  )
}

const withRows = (...highlights: string[]) => [
  (Story: () => ReactNode) => (
    <Rows highlights={highlights}>
      <Story />
    </Rows>
  )
]

export const DragToReorder: Story = {
  decorators: withRows('One', 'Two'),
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

// A blank row must not shift what happens to the rows around it.
export const BlankRows: Story = {
  decorators: withRows('One', '', 'Three'),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const expectRows = async (...rows: string[]) => {
      await waitFor(() => expect(texts(canvasElement)).toEqual(rows))
      await expect(canvas.getByRole('status')).toHaveTextContent(
        JSON.stringify(rows)
      )
    }
    const press = async (row: number, keys: string) => {
      canvas
        .getByRole('button', { name: `Reorder achievements ${row}` })
        .focus()
      await userEvent.keyboard(keys)
    }
    const click = (name: string) =>
      userEvent.click(canvas.getByRole('button', { name }))

    await expectRows('One', '', 'Three')
    await click('Switch section')
    await click('Switch section')
    await expectRows('One', '', 'Three')

    await press(1, '{ArrowDown}')
    await expectRows('', 'One', 'Three')
    await press(3, '{ArrowUp}')
    await expectRows('', 'Three', 'One')

    await click('Add highlight')
    await expectRows('', 'Three', 'One', '')
    await userEvent.keyboard('Four')
    await expectRows('', 'Three', 'One', 'Four')

    await click('Remove achievements 1')
    await expectRows('Three', 'One', 'Four')
    await userEvent.clear(canvas.getByRole('textbox', { name: /2$/ }))
    await expectRows('Three', '', 'Four')
    await click('Remove achievements 2')
    await expectRows('Three', 'Four')
    await click('Remove achievements 2')
    await click('Remove achievements 1')
    await expectRows()
    await click('Add highlight')
    await userEvent.keyboard('New')
    await expectRows('New')
  }
}
