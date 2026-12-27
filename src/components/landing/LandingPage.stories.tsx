import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { resume } from '@/stories/fixtures/resume'
import { LandingPage } from './LandingPage'

// The pictures follow the device's theme, not the theme picked in Storybook.
const meta = {
  component: LandingPage,
  args: { githubStars: 128 },
  tags: ['autodocs'],
  globals: { theme: 'light' },
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    localStorage.removeItem('jsonResume')
  }
} satisfies Meta<typeof LandingPage>
export default meta
type Story = StoryObj<typeof meta>

export const NewVisitor: Story = {}

export const Dark: Story = { globals: { theme: 'dark' } }

export const ReturningVisitor: Story = {
  beforeEach: () => {
    localStorage.setItem('jsonResume', JSON.stringify(resume))
  }
}

export const AsksBeforeDeletingADraft: Story = {
  ...ReturningVisitor,
  play: async ({ canvas, userEvent }) => {
    for (const name of ['Start a new one', 'Import JSON']) {
      await userEvent.click(canvas.getAllByRole('button', { name })[0])
      await screen.findByRole('dialog', { name: 'Start over?' })
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    }
    await expect(localStorage.getItem('jsonResume')).not.toBeNull()

    await userEvent.click(
      canvas.getAllByRole('button', { name: 'Start a new one' })[0]
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Start over' })
    )
    await expect(localStorage.getItem('jsonResume')).toBeNull()
  }
}

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } }
}
