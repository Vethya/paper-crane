import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, screen, waitFor } from 'storybook/test'
import { TagEditor } from './TagEditor'

const meta = {
  component: TagEditor,
  tags: ['autodocs'],
  args: {
    onBack: fn(),
    onCancel: fn(),
    onLockChange: fn(),
    onCreated: fn(),
    onUpdated: fn(),
    onDeleted: fn()
  },
  decorators: [
    (Story) => (
      <div className="w-[17.8125rem] rounded-app-panel bg-popover p-[13px]">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof TagEditor>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveFocus()
    await expect(canvas.getByRole('button', { name: 'Create' })).toBeDisabled()
  }
}
export const Create: Story = {
  args: { initialName: 'Frontend platform roles' }
}
export const Loading: Story = {
  ...Create,
  parameters: { apiLoading: true },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }))
    await expect(args.onLockChange).toHaveBeenLastCalledWith(true)
    await expect(
      canvas.getByRole('button', { name: 'Back to tags' })
    ).toBeDisabled()
  }
}
export const Edit: Story = {
  args: { tag: { _id: 'tag-1', name: 'Remote', color: 'blue' } }
}

export const DeleteAsksFirst: Story = {
  ...Edit,
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Delete' })
    await userEvent.click(button)
    await screen.findByRole('dialog', { name: 'Delete “Remote”?' })
    await expect(args.onDeleted).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(button).toHaveFocus())

    await userEvent.click(button)
    const dialog = await screen.findByRole('dialog')
    const confirm = [...dialog.querySelectorAll('button')].find(
      (el) => el.textContent === 'Delete'
    )!
    await userEvent.click(confirm)
    await waitFor(() => expect(args.onDeleted).toHaveBeenCalledWith('tag-1'))
    await waitFor(() => expect(args.onBack).toHaveBeenCalledOnce())
  }
}
