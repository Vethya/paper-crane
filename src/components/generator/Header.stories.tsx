import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { useState } from 'react'
import { useSetAtom } from 'jotai'
import { useHydrateAtoms } from 'jotai/utils'
import { resumeTitleAtom, loadedResumeIdAtom } from '@/atoms/resume'
import { formDataAtom } from '@/atoms/formData'
import type { FormValues } from '@/types'
import { Header } from './Header'

const meta = {
  component: Header,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' }
} satisfies Meta<typeof Header>
export default meta
type Story = StoryObj<typeof meta>

export const SignedIn: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: /Jordan Diaz/ })
    ).toBeVisible()
  }
}
export const SignedOut: Story = {
  parameters: { session: { data: null, isPending: false } }
}
export const Loading: Story = {
  parameters: { session: { data: null, isPending: true } }
}

function RenameHarness() {
  useHydrateAtoms([
    [resumeTitleAtom, 'Original resume'],
    [loadedResumeIdAtom, 'jordan'],
    [formDataAtom, { basics: { name: 'Jordan' } } as FormValues]
  ])
  const setFormData = useSetAtom(formDataAtom)
  const [showHeader, setShowHeader] = useState(true)

  return (
    <>
      {showHeader && <Header />}
      <button onClick={() => setShowHeader((shown) => !shown)}>
        Toggle header
      </button>
      <button
        onClick={() =>
          setFormData({ basics: { name: 'Jordan Diaz' } } as FormValues)
        }
      >
        Edit content
      </button>
    </>
  )
}

interface PatchRequest {
  body: { title?: string; content?: unknown }
  fail: () => void
  succeed: () => void
}

// Holds every resume save until the story answers it.
function deferSaves() {
  const original = globalThis.fetch
  const requests: PatchRequest[] = []
  globalThis.fetch = (input, init) => {
    if (init?.method !== 'PATCH') return original(input, init)
    const body = JSON.parse(String(init.body))
    return new Promise<Response>((resolve) =>
      requests.push({
        body,
        fail: () => resolve(new Response(null, { status: 503 })),
        succeed: () =>
          resolve(
            Response.json({
              _id: 'jordan',
              ...body,
              updatedAt: new Date().toISOString()
            })
          )
      })
    )
  }
  return { requests, restore: () => (globalThis.fetch = original) }
}

type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function rename(
  { canvas, userEvent }: Pick<PlayContext, 'canvas' | 'userEvent'>,
  title: string
) {
  await userEvent.click(canvas.getByTitle('Rename'))
  const input = canvas.getByRole('textbox', { name: 'Resume title' })
  await userEvent.clear(input)
  await userEvent.type(input, `${title}{Enter}`)
}

const renameStory: Story = {
  parameters: {
    nextjs: { navigation: { pathname: '/generator', query: { id: 'jordan' } } }
  },
  render: () => <RenameHarness />
}

export const RenameShowsSaving: Story = {
  ...renameStory,
  play: async ({ canvas, userEvent }) => {
    const { requests, restore } = deferSaves()
    try {
      await rename({ canvas, userEvent }, 'New name')
      await expect(await canvas.findByText('Saving')).toBeInTheDocument()
      await waitFor(() => expect(requests).toHaveLength(1))
      requests[0].succeed()
      await waitFor(() =>
        expect(canvas.queryByText('Saving')).not.toBeInTheDocument()
      )
      await expect(canvas.getByText('Saved')).toBeInTheDocument()
    } finally {
      restore()
    }
  }
}

export const FailedRenameRetries: Story = {
  ...renameStory,
  play: async ({ canvas, userEvent }) => {
    const { requests, restore } = deferSaves()
    try {
      await rename({ canvas, userEvent }, 'New name')
      await waitFor(() => expect(requests).toHaveLength(1))
      requests[0].fail()
      await expect(await canvas.findByText('Couldn’t save')).toBeVisible()
      await expect(canvas.getByTitle('Rename')).toHaveTextContent('New name')

      await waitFor(() => expect(requests).toHaveLength(2), { timeout: 4000 })
      await expect(requests[1].body.title).toBe('New name')
      requests[1].succeed()
      await expect(await canvas.findByText('Saved')).toBeInTheDocument()
    } finally {
      restore()
    }
  }
}

// Pressing Enter on an unchanged name that is not saved yet tries again.
export const ConfirmFailedRename: Story = {
  ...renameStory,
  play: async ({ canvas, userEvent }) => {
    const { requests, restore } = deferSaves()
    try {
      await rename({ canvas, userEvent }, 'New name')
      await waitFor(() => expect(requests).toHaveLength(1))
      requests[0].fail()
      await canvas.findByText('Couldn’t save')
      await userEvent.click(canvas.getByTitle('Rename'))
      await userEvent.keyboard('{Enter}')
      await waitFor(() => expect(requests).toHaveLength(2), { timeout: 900 })
      requests[1].succeed()
      await expect(await canvas.findByText('Saved')).toBeInTheDocument()
    } finally {
      restore()
    }
  }
}

export const QuickRenamesSaveInOrder: Story = {
  ...renameStory,
  play: async ({ canvas, userEvent }) => {
    const { requests, restore } = deferSaves()
    try {
      await rename({ canvas, userEvent }, 'First name')
      await rename({ canvas, userEvent }, 'Latest name')
      await expect(requests).toHaveLength(1)
      requests[0].succeed()
      await waitFor(() => expect(requests).toHaveLength(2), { timeout: 900 })
      await expect(requests[1].body.title).toBe('Latest name')
      requests[1].succeed()
      await expect(await canvas.findByText('Saved')).toBeInTheDocument()
      await expect(canvas.getByTitle('Rename')).toHaveTextContent('Latest name')
    } finally {
      restore()
    }
  }
}

// A failed rename keeps retrying after the editor closes. It must not
// replace a name that was chosen after the editor opened again.
export const OldRetryKeepsNewerName: Story = {
  ...renameStory,
  play: async ({ canvas, userEvent }) => {
    const { requests, restore } = deferSaves()
    const toggle = canvas.getByRole('button', { name: 'Toggle header' })
    try {
      await rename({ canvas, userEvent }, 'Old name')
      await waitFor(() => expect(requests).toHaveLength(1))
      requests[0].fail()
      await canvas.findByText('Couldn’t save')
      await userEvent.click(toggle)
      // Closing the header sends the name once more.
      await waitFor(() => expect(requests).toHaveLength(2))
      requests[1].fail()
      await userEvent.click(toggle)
      await rename({ canvas, userEvent }, 'Newer name')
      await waitFor(() => expect(requests).toHaveLength(3))
      requests[2].succeed()
      // Longer than the wait before the next retry of the old name.
      await new Promise((resolve) => setTimeout(resolve, 5500))
      await expect(requests.map(({ body }) => body.title)).toEqual([
        'Old name',
        'Old name',
        'Newer name'
      ])
    } finally {
      restore()
    }
  }
}

// A saved rename must not hide that the content is still unsaved.
export const RenameKeepsContentError: Story = {
  ...renameStory,
  play: async ({ canvas, userEvent }) => {
    const { requests, restore } = deferSaves()
    try {
      await userEvent.click(
        canvas.getByRole('button', { name: 'Edit content' })
      )
      await waitFor(() => expect(requests).toHaveLength(1), { timeout: 4000 })
      requests[0].fail()
      await canvas.findByText('Couldn’t save')
      await rename({ canvas, userEvent }, 'New name')
      await waitFor(() => expect(requests).toHaveLength(2))
      await expect(requests[1].body.title).toBe('New name')
      requests[1].succeed()
      await new Promise((resolve) => setTimeout(resolve, 300))
      await expect(canvas.queryByText('Saved')).not.toBeInTheDocument()
    } finally {
      restore()
    }
  }
}
