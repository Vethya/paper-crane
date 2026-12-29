import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'
import { GeneratorSkeleton } from './GeneratorLayout'

const meta = {
  component: GeneratorSkeleton,
  // The skeleton's panels are placeholders, not content to tab through.
  parameters: { layout: 'fullscreen', a11y: { test: 'todo' } }
} satisfies Meta<typeof GeneratorSkeleton>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

// On a very wide screen the editor stops at 1800px and stays centered. The
// background still fills the screen.
export const WideScreen: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 2600 }}>
        <Story />
      </div>
    )
  ],
  play: async ({ canvasElement }) => {
    const main = canvasElement.querySelector('main')!
    const editor = main.firstElementChild!.getBoundingClientRect()
    const screen = main.getBoundingClientRect()
    await expect(screen.width).toBe(2600)
    await expect(editor.width).toBe(1800)
    await expect(editor.left - screen.left).toBe(screen.right - editor.right)
  }
}
