import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useHydrateAtoms } from 'jotai/utils'
import { expect, mocked, screen, spyOn, waitFor } from 'storybook/test'
import { resumePhotoAtom } from '@/atoms/resume'
import { Toaster } from '@/components/ui/sonner'
import { getEngineDownload } from '@/lib/latex'
import { resume } from '@/stories/fixtures/resume'
import { seeded } from '@/stories/seed'
import { Preview } from './Preview'

const meta = {
  component: Preview,
  tags: ['autodocs'],
  decorators: [seeded],
  parameters: { state: { pdf: true } }
} satisfies Meta<typeof Preview>
export default meta
type Story = StoryObj<typeof meta>

export const Populated: Story = {}
export const Empty: Story = { parameters: { state: { pdf: false } } }
export const Loading: Story = { parameters: { state: { loading: true } } }
export const DownloadingEngine: Story = {
  beforeEach: () => {
    mocked(getEngineDownload).mockReturnValue({ loaded: 42, total: 100 })
  },
  play: async ({ canvas }) => {
    await expect(canvas.findByText('Hang tight!')).resolves.toBeVisible()
    await expect(canvas.getByText('42%')).toBeVisible()
  }
}
export const NextPage: Story = {
  play: async ({ canvas, userEvent }) => {
    await waitFor(() => expect(canvas.getByTitle('Next page')).toBeEnabled())
    await userEvent.click(await canvas.findByTitle('Next page'))
    await expect(canvas.findByText(/Engineer · Page 2/)).resolves.toBeVisible()
  }
}

function PreviewWithPhoto() {
  useHydrateAtoms([[resumePhotoAtom, '/api/resumes/jordan/photo?v=1']])
  return <Preview />
}

export const SourceZipWithPhoto: Story = {
  parameters: {
    state: { pdf: true, form: { ...resume, selectedTemplate: 10 } }
  },
  render: () => <PreviewWithPhoto />,
  play: async ({ canvas, userEvent }) => {
    const bodies: { photo?: string }[] = []
    // Stops the browser from saving the file.
    const save = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      () => {}
    )
    const request = spyOn(globalThis, 'fetch').mockImplementation(
      async (input, init) => {
        if (String(input) === '/api/generate-source')
          bodies.push(JSON.parse(String(init?.body)))
        return new Response('photo')
      }
    )
    try {
      await userEvent.click(canvas.getByTitle('Download'))
      await userEvent.click(
        await screen.findByRole('menuitem', { name: /LaTeX source/ })
      )
      await waitFor(() => expect(save).toHaveBeenCalledOnce())
      await expect(bodies).toHaveLength(1)
      await expect(bodies[0].photo).toBe(btoa('photo'))
      // The accessibility check needs the closed menu.
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    } finally {
      save.mockRestore()
      request.mockRestore()
    }
  }
}

// The menu closes on click, so a toast shows the wait and then the result.
export const SourceZipFails: Story = {
  render: () => (
    <>
      <Preview />
      <Toaster />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    let fail = () => {}
    const request = spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise((_, reject) => (fail = () => reject(new Error())))
    )
    try {
      await userEvent.click(canvas.getByTitle('Download'))
      await userEvent.click(
        await screen.findByRole('menuitem', { name: /LaTeX source/ })
      )
      await screen.findByText('Preparing your ZIP')
      fail()
      await screen.findByText('Unable to download the LaTeX source.')
      await waitFor(() =>
        expect(screen.queryByText('Preparing your ZIP')).toBeNull()
      )
      // The accessibility check needs the closed menu.
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    } finally {
      request.mockRestore()
    }
  }
}
