import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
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

export const Idle: Story = {}
export const Pending: Story = { args: { state: 'pending' } }
export const Saving: Story = {
  args: { state: 'saving' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving')
  }
}
export const Error: Story = { args: { state: 'error' } }
export const Reviewing: Story = { args: { state: 'saving', reviewing: true } }

const sequence: SaveState[] = ['pending', 'saving', 'saved', 'idle']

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

// Saving shows a spinner, then a check mark that fades out at idle.
export const SaveCycleStory: Story = {
  name: 'Save cycle',
  render: () => <SaveCycle />,
  play: async ({ canvas, userEvent }) => {
    const next = canvas.getByRole('button', { name: 'Next state' })
    await userEvent.click(next)
    await expect(canvas.getByRole('status')).toHaveTextContent('Saving')
    await userEvent.click(next)
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('Saved')
    )
    await userEvent.click(next)
    await waitFor(() =>
      expect(canvas.getByRole('status')).toHaveTextContent('')
    )
  }
}
