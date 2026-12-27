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
