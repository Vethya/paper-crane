import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor, within } from 'storybook/test'
import { useState } from 'react'
import type { SaveState } from '@/atoms/saveState'
import { SaveStatus } from './SaveStatus'

const meta = {
  component: SaveStatus,
  tags: ['autodocs'],
  args: { state: 'idle', reviewing: false }
} satisfies Meta<typeof SaveStatus>
export default meta
type Story = StoryObj<typeof meta>

// Hovering the icon shows a tooltip that explains it.
async function expectTooltip(
  canvas: ReturnType<typeof within>,
  hover: (element: Element) => Promise<void>,
  text: string
) {
  await hover(canvas.getByRole('status'))
  await expect(
    await within(document.body).findByRole('tooltip')
  ).toHaveTextContent(text)
}

// Nothing waits to save: the check mark stays.
export const Idle: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saved')
    await expectTooltip(canvas, userEvent.hover, 'All changes saved')
  }
}
// A change waits for the autosave delay. It is not saved yet.
export const Pending: Story = {
  args: { state: 'pending' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving')
  }
}
export const Saving: Story = {
  args: { state: 'saving' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving')
    await expectTooltip(canvas, userEvent.hover, 'Saving…')
  }
}
export const Saved: Story = {
  args: { state: 'saved' },
  play: async ({ canvas, userEvent }) => {
    await expectTooltip(canvas, userEvent.hover, 'All changes saved')
  }
}
export const Error: Story = { args: { state: 'error' } }
export const Reviewing: Story = { args: { state: 'saving', reviewing: true } }

const sequence: SaveState[] = ['idle', 'pending', 'saving', 'saved', 'idle']

function SaveCycle() {
  const [step, setStep] = useState(0)
  return (
    <div className="flex items-center gap-3">
      <button onClick={() => setStep((s) => (s + 1) % sequence.length)}>
        Next state
      </button>
      <span>{sequence[step]}</span>
      <SaveStatus state={sequence[step]} reviewing={false} />
    </div>
  )
}

// The check mark turns into a spinner while saving, then back. It stays at idle.
export const SaveCycleStory: Story = {
  name: 'Save cycle',
  render: () => <SaveCycle />,
  play: async ({ canvas, userEvent }) => {
    const next = canvas.getByRole('button', { name: 'Next state' })
    const status = () => canvas.getByRole('status')
    await expect(status()).toHaveTextContent('Saved')
    await userEvent.click(next)
    await waitFor(() => expect(status()).toHaveTextContent('Saving'))
    await userEvent.click(next)
    await expect(status()).toHaveTextContent('Saving')
    await userEvent.click(next)
    await waitFor(() => expect(status()).toHaveTextContent(/^Saved$/))
    await userEvent.click(next)
    await expect(status()).toHaveTextContent(/^Saved$/)
  }
}
