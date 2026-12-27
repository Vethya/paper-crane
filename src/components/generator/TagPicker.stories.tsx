import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, screen, waitFor } from 'storybook/test'
import { createStore, Provider, useSetAtom } from 'jotai'
import { useState, type ReactNode } from 'react'
import { loadedResumeIdAtom } from '@/atoms/resume'
import { resumeTagsAtom } from '@/atoms/resumeTags'
import { TagPicker } from './TagPicker'
import { Header } from './Header'

const tags = [
  { _id: 'tag-1', name: 'Remote', color: 'blue' },
  { _id: 'tag-2', name: 'Full-time', color: 'green' },
  { _id: 'tag-3', name: 'Frontend', color: 'gray' }
]

function SeedTags({
  names,
  loadedId,
  children
}: {
  names: string[]
  loadedId: string | null
  children: ReactNode
}) {
  const [store] = useState(() => {
    const store = createStore()
    store.set(resumeTagsAtom, names)
    store.set(loadedResumeIdAtom, loadedId)
    return store
  })
  return <Provider store={store}>{children}</Provider>
}

const meta = {
  component: TagPicker,
  tags: ['autodocs'],
  parameters: {
    nextjs: { navigation: { query: { id: 'jordan' } } },
    a11y: { test: 'error' }
  },
  decorators: [
    (Story, { parameters }) => (
      <SeedTags
        names={parameters.attachedTags ?? []}
        loadedId={parameters.loadedId ?? 'jordan'}
      >
        <div className="flex justify-end">
          <Story />
        </div>
      </SeedTags>
    )
  ],
  play: async ({ canvas, userEvent, parameters }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Tags' }))
    const text = await canvas.findByText(
      parameters.apiData?.length ? 'Remote' : 'No tags yet'
    )
    await waitFor(() => expect(text).toBeVisible())
  }
} satisfies Meta<typeof TagPicker>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Populated: Story = { parameters: { apiData: tags } }

export const Keyboard: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('textbox')).toHaveFocus()
    await canvas.findByRole('checkbox', { name: 'Remote' })
    await userEvent.keyboard('{ArrowDown} ')
    await expect(canvas.getByRole('checkbox', { name: 'Remote' })).toBeChecked()
    await userEvent.keyboard('{ArrowRight}{Enter}')
    await expect(
      canvas.getByRole('checkbox', { name: 'Full-time' })
    ).toBeChecked()
    await userEvent.keyboard('{End}')
    await expect(
      canvas.getByRole('checkbox', { name: 'Frontend' })
    ).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}{Home}')
    await expect(canvas.getByRole('checkbox', { name: 'Remote' })).toHaveFocus()
    await userEvent.tab()
    const edit = canvas.getByRole('button', { name: 'Edit tag Remote' })
    await expect(edit).toHaveFocus()
    await waitFor(() => expect(edit).toHaveStyle({ opacity: '1' }))
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('textbox', { name: 'Tag name' })).toHaveValue(
      'Remote'
    )
    await userEvent.click(canvas.getByRole('button', { name: 'Back to tags' }))
    await expect(canvas.getByRole('checkbox', { name: 'Remote' })).toBeChecked()
  }
}

export const EscapeRestoresFocus: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Tags' })
    await userEvent.click(trigger)
    await userEvent.keyboard('{Escape}')
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument()
    await expect(trigger).toHaveFocus()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  }
}

export const AttachedTags: Story = {
  parameters: { apiData: tags, attachedTags: tags.map((tag) => tag.name) },
  play: async ({ canvas }) => {
    const trigger = await canvas.findByRole('button', {
      name: 'Tags: Remote, Full-time, Frontend'
    })
    await expect(trigger.children).toHaveLength(3)
  }
}

const manyTags = [
  'blue',
  'red',
  'green',
  'pink',
  'gray',
  'orange',
  'purple'
].map((color, index) => ({ _id: `tag-${index}`, name: `Tag ${index}`, color }))

export const ManyAttached: Story = {
  parameters: {
    apiData: manyTags,
    attachedTags: manyTags.map((tag) => tag.name)
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = await canvas.findByRole('button', { name: /^Tags: Tag 0/ })
    await expect(trigger).toHaveTextContent('+2')
    await userEvent.click(trigger)
    // Down and up move between rows of four.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(canvas.getByRole('checkbox', { name: 'Tag 4' })).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(canvas.getByRole('checkbox', { name: 'Tag 0' })).toHaveFocus()
  }
}

export const FilterAndCreate: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Tags' }))
    await canvas.findByRole('checkbox', { name: 'Remote' })
    await userEvent.type(canvas.getByRole('textbox'), 'Front')
    await userEvent.keyboard('{ArrowDown}')
    await expect(
      canvas.getByRole('checkbox', { name: 'Frontend' })
    ).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole('button', { name: 'Edit tag Frontend' })
    ).toHaveFocus()
    await userEvent.tab()
    await expect(
      canvas.getByRole('button', { name: 'Create “Front”' })
    ).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByRole('textbox', { name: 'Tag name' })).toHaveValue(
      'Front'
    )
    await userEvent.keyboard('{Escape}')
  }
}

export const DeleteFromPopup: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Tags' }))
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Edit tag Remote' })
    )
    // Leaving the question, by key or by pressing outside, keeps the popup.
    await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
    await screen.findByRole('dialog', { name: /^Delete/ })
    await userEvent.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /^Delete/ })).toBeNull()
    )
    await expect(canvas.getByRole('textbox')).toHaveValue('Remote')
    await userEvent.keyboard('{Escape}')
    await expect(canvas.queryByRole('dialog')).toBeNull()
  }
}

export const LongNames: Story = {
  parameters: {
    apiData: tags.map((tag) => ({
      ...tag,
      name: `${tag.name} with a very long descriptive name`
    })),
    attachedTags: tags.map(
      (tag) => `${tag.name} with a very long descriptive name`
    )
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = await canvas.findByRole('button', { name: /Tags: Remote/ })
    await userEvent.click(trigger)
    await expect(canvas.getAllByRole('checkbox')).toHaveLength(3)
  }
}

export const InHeader: Story = {
  parameters: {
    layout: 'fullscreen',
    apiData: tags,
    attachedTags: tags.map((tag) => tag.name),
    nextjs: { navigation: { pathname: '/generator', query: { id: 'jordan' } } }
  },
  render: () => <Header />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /^Tags:/ }))
    const option = canvas.getByRole('checkbox', { name: 'Remote' })
    await waitFor(() => expect(option).toBeVisible())
  }
}

// A tag API that remembers changes. It records the tags each save sends.
function fakeTagApi() {
  const original = globalThis.fetch
  const saves: string[][] = []
  let stored = tags
  globalThis.fetch = async (input, init) => {
    const [, , resource, id] = String(input).split('/')
    const body = init?.body ? JSON.parse(String(init.body)) : {}
    if (resource === 'resumes' && body.tags) saves.push(body.tags)
    if (resource !== 'tags') return original(input, init)
    if (init?.method === 'DELETE') {
      stored = stored.filter((tag) => tag._id !== id)
      return new Response(null, { status: 204 })
    }
    if (init?.method === 'PATCH') {
      stored = stored.map((tag) => (tag._id === id ? { ...tag, ...body } : tag))
      return Response.json(stored.find((tag) => tag._id === id))
    }
    if (init?.method === 'POST') {
      stored = [...stored, { _id: 'tag-new', ...body }]
      return Response.json(stored.at(-1))
    }
    return Response.json(stored)
  }
  return { saves, restore: () => (globalThis.fetch = original) }
}

function FinishLoading() {
  const setLoadedId = useSetAtom(loadedResumeIdAtom)
  const setTags = useSetAtom(resumeTagsAtom)
  return (
    <button
      onClick={() => {
        setLoadedId('jordan')
        setTags(['Frontend'])
      }}
    >
      Finish loading
    </button>
  )
}

// Until this resume loads, the tags still belong to the one opened before it.
export const WaitsForResume: Story = {
  parameters: { apiData: tags, attachedTags: ['Remote'], loadedId: 'before' },
  render: () => (
    <>
      <FinishLoading />
      <TagPicker />
    </>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Tags' })).toBeDisabled()
    await userEvent.click(
      canvas.getByRole('button', { name: 'Finish loading' })
    )
    await expect(
      await canvas.findByRole('button', { name: 'Tags: Frontend' })
    ).toBeEnabled()
  }
}

export const RenameJustPickedTag: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    const { saves, restore } = fakeTagApi()
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Tags' }))
      await userEvent.click(
        await canvas.findByRole('checkbox', { name: 'Remote' })
      )
      await userEvent.click(
        canvas.getByRole('button', { name: 'Edit tag Remote' })
      )
      const name = canvas.getByRole('textbox', { name: 'Tag name' })
      await userEvent.clear(name)
      await userEvent.type(name, 'Hybrid{Enter}')
      await waitFor(() => expect(saves).toEqual([['Hybrid']]), {
        timeout: 4000
      })
    } finally {
      restore()
    }
  }
}

export const RecreateDeletedTag: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    const { saves, restore } = fakeTagApi()
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Tags' }))
      await userEvent.click(
        await canvas.findByRole('checkbox', { name: 'Remote' })
      )
      await waitFor(() => expect(saves).toEqual([['Remote']]), {
        timeout: 4000
      })
      await userEvent.click(
        canvas.getByRole('button', { name: 'Edit tag Remote' })
      )
      await userEvent.click(canvas.getByRole('button', { name: 'Delete' }))
      const dialog = await screen.findByRole('dialog', { name: /^Delete/ })
      await userEvent.click(
        [...dialog.querySelectorAll('button')].find(
          (button) => button.textContent === 'Delete'
        )!
      )
      await userEvent.type(
        await canvas.findByRole('textbox', { name: 'Search or create' }),
        'Remote'
      )
      await userEvent.click(
        await canvas.findByRole('button', { name: 'Create “Remote”' })
      )
      await userEvent.click(canvas.getByRole('button', { name: 'Create' }))
      await waitFor(() => expect(saves).toEqual([['Remote'], ['Remote']]), {
        timeout: 4000
      })
    } finally {
      restore()
    }
  }
}

const discard = () =>
  screen.queryByRole('dialog', { name: 'Discard your changes?' })

export const DiscardAsksFirst: Story = {
  parameters: { apiData: tags },
  play: async ({ canvas, userEvent }) => {
    const { restore } = fakeTagApi()
    try {
      const trigger = canvas.getByRole('button', { name: 'Tags' })
      const name = () => canvas.getByRole('textbox', { name: 'Tag name' })
      const answer = async (label: string) => {
        await screen.findByRole('dialog', { name: 'Discard your changes?' })
        await userEvent.click(screen.getByRole('button', { name: label }))
        await waitFor(() => expect(discard()).toBeNull())
      }
      const edit = async () =>
        userEvent.click(
          await canvas.findByRole('button', { name: 'Edit tag Remote' })
        )
      await userEvent.click(trigger)

      // Nothing changed, so nothing to ask.
      await edit()
      await userEvent.click(
        canvas.getByRole('button', { name: 'Back to tags' })
      )
      await expect(discard()).toBeNull()

      // Every way out asks, and Cancel keeps the edit.
      await edit()
      await userEvent.type(name(), ' first')
      await userEvent.click(document.body)
      await answer('Cancel')
      await userEvent.click(trigger)
      await answer('Cancel')
      await userEvent.click(
        canvas.getByRole('button', { name: 'Back to tags' })
      )
      await answer('Cancel')
      await userEvent.click(name())
      await userEvent.keyboard('{Escape}')
      await answer('Cancel')
      await expect(name()).toHaveValue('Remote first')

      // Going back returns to the list. Closing closes the popup.
      await userEvent.click(
        canvas.getByRole('button', { name: 'Back to tags' })
      )
      await answer('Discard')
      await canvas.findByRole('checkbox', { name: 'Remote' })
      await edit()
      await userEvent.click(canvas.getByRole('button', { name: 'red' }))
      await userEvent.keyboard('{Escape}')
      await answer('Discard')
      await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull())
      await expect(trigger).toHaveFocus()

      // Saving is not leaving, so it does not ask.
      await userEvent.click(trigger)
      await edit()
      await userEvent.type(name(), ' first{Enter}')
      await canvas.findByRole('checkbox', { name: 'Remote first' })
      await expect(discard()).toBeNull()
    } finally {
      restore()
    }
  }
}
