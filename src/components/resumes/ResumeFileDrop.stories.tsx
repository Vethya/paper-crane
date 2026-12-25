import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor, within } from 'storybook/test'
import { useCallback, useState } from 'react'
import { resume } from '@/stories/fixtures/resume'
import { ImportResumeDialog } from './ImportResumeDialog'
import { ResumeFileDrop } from './ResumeFileDrop'

// The resumes page: a drop anywhere opens the import dialog with the file.
function PageHarness() {
  const [droppedFile, setDroppedFile] = useState<File | null>(null)
  const clear = useCallback(() => setDroppedFile(null), [])
  return (
    <div className="min-h-[480px] p-6">
      <ResumeFileDrop onFile={setDroppedFile} />
      <ImportResumeDialog
        droppedFile={droppedFile}
        onDroppedFileHandled={clear}
      >
        <button>Import</button>
      </ImportResumeDialog>
      <p className="mt-4 text-sm text-slate-400">My Resumes</p>
    </div>
  )
}

function fileDrag(type: string, file: File) {
  const data = new DataTransfer()
  data.items.add(file)
  return new DragEvent(type, {
    bubbles: true,
    cancelable: true,
    dataTransfer: data
  })
}

const meta = {
  component: ResumeFileDrop,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen', a11y: { test: 'todo' } },
  args: { onFile: () => {} },
  render: () => <PageHarness />
} satisfies Meta<typeof ResumeFileDrop>
export default meta
type Story = StoryObj<typeof meta>

export const DropToImport: Story = {
  play: async ({ canvasElement }) => {
    const file = new File([JSON.stringify(resume)], 'Jane_Doe_Google.json', {
      type: 'application/json'
    })
    const target = canvasElement.querySelector('p')!
    target.dispatchEvent(fileDrag('dragenter', file))
    target.dispatchEvent(fileDrag('dragover', file))
    const body = within(document.body)
    await waitFor(() =>
      expect(body.getByText('Drop to import your resume')).toBeVisible()
    )

    target.dispatchEvent(fileDrag('drop', file))
    await waitFor(() =>
      expect(body.queryByText('Drop to import your resume')).toBeNull()
    )
    const dialog = await body.findByRole('dialog')
    await waitFor(() =>
      expect(within(dialog).getByText('Jane_Doe_Google.json')).toBeVisible()
    )
    await expect(within(dialog).getByLabelText('Title')).toHaveValue(
      'Jane_Doe_Google'
    )
  }
}

// Dragging something that is not a file (such as text) shows no overlay.
export const IgnoresNonFiles: Story = {
  play: async ({ canvasElement }) => {
    const data = new DataTransfer()
    data.setData('text/plain', 'hello')
    canvasElement.dispatchEvent(
      new DragEvent('dragenter', { bubbles: true, dataTransfer: data })
    )
    await new Promise((resolve) => setTimeout(resolve, 200))
    await expect(
      within(document.body).queryByText('Drop to import your resume')
    ).toBeNull()
  }
}

// With a dialog already open, a file drag shows no overlay.
export const DialogOpen: Story = {
  play: async ({ canvasElement, userEvent }) => {
    const body = within(document.body)
    await userEvent.click(body.getByRole('button', { name: 'Import' }))
    await body.findByRole('dialog')
    const file = new File(['{}'], 'other.json', { type: 'application/json' })
    canvasElement.dispatchEvent(fileDrag('dragenter', file))
    await new Promise((resolve) => setTimeout(resolve, 200))
    await expect(body.queryByText('Drop to import your resume')).toBeNull()
  }
}
