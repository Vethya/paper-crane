import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useHydrateAtoms } from 'jotai/utils'
import { expect, spyOn, waitFor, within } from 'storybook/test'
import { Toaster } from '@/components/ui/sonner'
import { loadedResumeIdAtom, resumePhotoAtom } from '@/atoms/resume'
import { FormFixture } from '@/stories/fixtures/FormFixture'
import { fullResume } from '@/stories/fixtures/resume'
import { PhotoField } from './PhotoField'

type Props = { template: number; photo: string | null }

function Field({ template, photo }: Props) {
  useHydrateAtoms([
    [loadedResumeIdAtom, 'jordan'],
    [resumePhotoAtom, photo]
  ] as const)
  return (
    <FormFixture values={{ ...fullResume, selectedTemplate: template }}>
      {/* The form panel's background, so contrast checks match the app. */}
      <div className="bg-app-surface p-6">
        <PhotoField />
      </div>
      <Toaster />
    </FormFixture>
  )
}

const meta = {
  component: Field,
  args: { template: 1, photo: '/templates/previews/template1.png' },
  parameters: { nextjs: { navigation: { query: { id: 'jordan' } } } }
} satisfies Meta<typeof Field>
export default meta
type Story = StoryObj<typeof meta>
type UserEvent = Parameters<NonNullable<Story['play']>>[0]['userEvent']

const notice = /This template doesn't show a photo/

export const TemplateWithoutPhoto: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'switch to template 7, 10, 11, 12, 13, or 14.'
    )
    await expect(
      canvas.getByRole('button', { name: 'Change photo' })
    ).toHaveAccessibleDescription(notice)
  }
}

export const TemplateWithoutPhotoLight: Story = {
  ...TemplateWithoutPhoto,
  globals: { theme: 'light' }
}

export const NoPhoto: Story = {
  args: { photo: null },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Add photo' })
    ).toBeVisible()
    await expect(canvas.queryByText(notice)).toBeNull()
  }
}

// The photo is still stored, so it can be changed or removed.
export const PhotoCannotLoad: Story = {
  args: { photo: '/no-such-photo.jpg', template: 10 },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.queryByRole('img')).toBeNull())
    await expect(
      canvas.getByRole('button', { name: 'Change photo' })
    ).toBeEnabled()
    await expect(canvas.getByRole('button', { name: 'Remove' })).toBeEnabled()
  }
}

export const TemplateWithPhoto: Story = {
  args: { template: 10 },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('Your profile photo')).toBeVisible()
    await expect(canvas.queryByText(notice)).toBeNull()
  }
}

async function photoFile() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 80
  canvas.getContext('2d')!.fillRect(0, 0, 80, 80)
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((result) => resolve(result!))
  )
  return new File([blob], 'me.png', { type: 'image/png' })
}

const page = within(document.body)
const click = async (userEvent: UserEvent, name: string) =>
  userEvent.click(await page.findByRole('button', { name }))

async function pickPhoto(userEvent: UserEvent) {
  await userEvent.upload(page.getByLabelText('Photo file'), await photoFile())
  await page.findByRole('dialog')
}

const expectFocusOn = (name: string) =>
  waitFor(() => expect(page.getByRole('button', { name })).toHaveFocus())

export const CancelReturnsFocus: Story = {
  play: async ({ userEvent }) => {
    await pickPhoto(userEvent)
    await click(userEvent, 'Cancel')
    await expectFocusOn('Change photo')
    await click(userEvent, 'Remove')
    await click(userEvent, 'Cancel')
    await expectFocusOn('Change photo')
  }
}

export const SaveReturnsFocus: Story = {
  args: { photo: null, template: 10 },
  parameters: { apiData: { photoId: 'new' } },
  play: async ({ userEvent }) => {
    await pickPhoto(userEvent)
    await click(userEvent, 'Save photo')
    await expectFocusOn('Change photo')
  }
}

export const StorageUnavailable: Story = {
  args: { photo: null },
  parameters: { apiError: true },
  play: async ({ userEvent }) => {
    await pickPhoto(userEvent)
    await click(userEvent, 'Save photo')
    await expect(
      await page.findByText(/Photo storage is not available on this server/)
    ).toBeInTheDocument()
    // The dialog stays open, so the crop is not lost.
    await expect(page.getByRole('dialog')).toBeInTheDocument()
  }
}

export const StalledUpload: Story = {
  play: async ({ userEvent }) => {
    const limit = new AbortController()
    const timeout = spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal)
    globalThis.fetch = (_, init) =>
      new Promise((_, reject) =>
        init?.signal?.addEventListener('abort', () => reject(new Error()))
      )
    await pickPhoto(userEvent)
    await click(userEvent, 'Save photo')
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await expect(
      page.getByRole('button', { name: /Save photo/ })
    ).toHaveAttribute('aria-busy', 'true')
    // The crop is drawn first, so wait for the request to start.
    await waitFor(() => expect(timeout).toHaveBeenCalledWith(30_000))
    limit.abort()
    timeout.mockRestore()
    await page.findByText('Unable to save the photo.')
    await click(userEvent, 'Cancel')
    await expectFocusOn('Change photo')
  }
}

export const SessionExpired: Story = {
  play: async ({ userEvent }) => {
    globalThis.fetch = async () => new Response(null, { status: 401 })
    await pickPhoto(userEvent)
    await click(userEvent, 'Save photo')
    await expect(
      await page.findByText('Sign in again to save the photo.')
    ).toBeInTheDocument()
  }
}

function fileDrag(target: Element, type: string, ...files: File[]) {
  const dataTransfer = new DataTransfer()
  for (const file of files) dataTransfer.items.add(file)
  const event = new DragEvent(type, {
    bubbles: true,
    cancelable: true,
    dataTransfer
  })
  target.dispatchEvent(event)
  return event
}

function hover(target: Element, ...files: File[]) {
  fileDrag(target, 'dragenter', ...files)
  return fileDrag(target, 'dragover', ...files)
}

const row = () => page.getByTestId('photo-drop')
const hint = () => page.queryByText('Drop photo here')

export const DropPhoto: Story = {
  args: { photo: null },
  play: async ({ userEvent }) => {
    const photo = await photoFile()
    hover(document.body, photo)
    await waitFor(() => expect(hint()).toBeVisible())
    hover(row(), photo)
    fileDrag(row(), 'drop', photo)
    await expect(await page.findByRole('dialog')).toHaveTextContent(
      'Crop photo'
    )
    await expect(hint()).toBeNull()
    await click(userEvent, 'Cancel')
    await expectFocusOn('Add photo')
  }
}

export const DropMissesRow: Story = {
  play: async () => {
    const photo = await photoFile()
    hover(document.body, photo)
    const drop = fileDrag(document.body, 'drop', photo)
    // Otherwise the browser would open the file.
    await expect(drop.defaultPrevented).toBe(true)
    await waitFor(() => expect(hint()).toBeNull())
    await expect(page.queryByRole('dialog')).toBeNull()
  }
}

export const DragLeavesWindow: Story = {
  play: async () => {
    const photo = await photoFile()
    hover(document.body, photo)
    await waitFor(() => expect(hint()).toBeVisible())
    // Crossing into another element keeps the hint.
    hover(row(), photo)
    fileDrag(document.body, 'dragleave', photo)
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(hint()).toBeVisible()
    fileDrag(row(), 'dragleave', photo)
    await waitFor(() => expect(hint()).toBeNull())
  }
}

export const DropWrongFile: Story = {
  args: { template: 10 },
  play: async ({ userEvent }) => {
    const text = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    hover(row(), text)
    fileDrag(row(), 'drop', text)
    const message = /Unable to open that file/
    await page.findByText(message)
    await expect(page.getByRole('status')).toHaveTextContent(message)
    await expect(
      page.getByRole('button', { name: 'Change photo' })
    ).toHaveAccessibleDescription(message)
    await pickPhoto(userEvent)
    await expect(page.queryByText(message)).toBeNull()
  }
}

export const DropSeveralFiles: Story = {
  play: async () => {
    const photo = await photoFile()
    hover(row(), photo, photo)
    fileDrag(row(), 'drop', photo, photo)
    await page.findByText('Drop one photo at a time.')
    await expect(page.queryByRole('dialog')).toBeNull()
  }
}

// Dragging a resume item, or an image that is already on the page.
export const IgnoresPageDrags: Story = {
  play: async ({ canvas }) => {
    const photo = await photoFile()
    const image = canvas.getByAltText('Your profile photo')
    fileDrag(image, 'dragstart', photo)
    await expect(hover(row(), photo).defaultPrevented).toBe(false)
    fileDrag(row(), 'drop', photo)
    fileDrag(image, 'dragend', photo)
    await expect(hover(row()).defaultPrevented).toBe(false)
    await new Promise((resolve) => setTimeout(resolve, 100))
    await expect(hint()).toBeNull()
    await expect(page.queryByRole('dialog')).toBeNull()
  }
}

export const IgnoresDropWhileSaving: Story = {
  play: async ({ userEvent }) => {
    globalThis.fetch = () => new Promise(() => {})
    const photo = await photoFile()
    await pickPhoto(userEvent)
    await click(userEvent, 'Save photo')
    await waitFor(() =>
      expect(page.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    )
    await expect(hover(row(), photo).dataTransfer!.dropEffect).toBe('none')
    await expect(fileDrag(row(), 'drop', photo).defaultPrevented).toBe(true)
    await expect(hint()).toBeNull()
    await expect(page.getAllByRole('dialog')).toHaveLength(1)
  }
}

export const SignedOutDrop: Story = {
  parameters: { nextjs: { navigation: { query: {} } } },
  play: async () => {
    const photo = await photoFile()
    hover(row(), photo)
    await expect(fileDrag(row(), 'drop', photo).defaultPrevented).toBe(true)
    await expect(hint()).toBeNull()
    await expect(page.queryByRole('dialog')).toBeNull()
  }
}
