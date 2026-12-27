import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { ComponentsDemo } from './ComponentsDemo'

const meta = {
  component: ComponentsDemo,
  tags: ['autodocs']
} satisfies Meta<typeof ComponentsDemo>
export default meta
type Story = StoryObj<typeof meta>

export const Playing: Story = {}

export const Paused: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Pause animation' })
    )
    await expect(
      canvas.getByRole('button', { name: 'Play animation' })
    ).toBeVisible()
  }
}

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } }
}
