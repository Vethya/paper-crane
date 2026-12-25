import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useRef, useState } from 'react'
import { expect, waitFor, type within } from 'storybook/test'
import { AddToClaudeCard } from './AddToClaudeCard'

const KEY = 'claude-card-hidden:story-user'
const CLAUDE = 'https://claude.ai/oauth/mcp-oauth-client-metadata'
const CLAUDE_CODE = 'https://claude.ai/oauth/claude-code-client-metadata'

// Stands in for My Resumes, which moves focus to its heading.
function Page({ show }: { show: boolean }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [visit, setVisit] = useState(0)
  return (
    <div className="p-6">
      <h1 ref={headingRef} tabIndex={-1} className="mb-4 text-white">
        My Resumes
      </h1>
      <AddToClaudeCard
        key={visit}
        show={show}
        onHide={() => headingRef.current?.focus()}
      />
      <button className="text-white" onClick={() => setVisit(visit + 1)}>
        Visit again
      </button>
    </div>
  )
}

// Counts the consent requests, so a story can expect none.
let requests = 0

const meta = {
  component: AddToClaudeCard,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen', apiData: [] },
  args: { show: true, onHide: () => {} },
  render: ({ show }) => <Page show={show} />,
  beforeEach: ({ parameters }) => {
    localStorage.removeItem(KEY)
    if (parameters.hidden) localStorage.setItem(KEY, '1')
    requests = 0
    const original = globalThis.fetch
    globalThis.fetch = (input, init) => {
      if (String(input).includes('/oauth2/get-consents')) requests++
      return original(input, init)
    }
    return () => {
      globalThis.fetch = original
      localStorage.removeItem(KEY)
    }
  }
} satisfies Meta<typeof AddToClaudeCard>
export default meta
type Story = StoryObj<typeof meta>

type Canvas = ReturnType<typeof within>
const card = (canvas: Canvas) =>
  canvas.queryByRole('region', { name: 'Edit your resumes in Claude' })

// Waits long enough for the request to settle before expecting no card.
async function expectNoCard(canvas: Canvas) {
  await new Promise((resolve) => setTimeout(resolve, 100))
  await expect(card(canvas)).toBeNull()
}

export const Default: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(card(canvas)).toBeVisible())
    const link = canvas.getByRole('link', { name: 'Add to Claude' })
    await expect(link).toHaveAttribute('href', '/connect/claude')
    await expect(link).toHaveAttribute('target', '_blank')
    // Closing gives no message, so the card itself says where to find the link.
    await expect(canvas.getByText(/^Also in your profile menu/)).toBeVisible()
  }
}
export const Light: Story = { ...Default, globals: { theme: 'light' } }
export const Phone: Story = {
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    await waitFor(() => expect(card(canvas)).toBeVisible())
    const region = card(canvas)!
    await expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth)
    const box = region.getBoundingClientRect()
    await expect(box.left).toBeGreaterThanOrEqual(0)
    await expect(box.right).toBeLessThanOrEqual(window.innerWidth)
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight)
  }
}

export const Dismiss: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole('button', { name: 'Dismiss' })
    )
    await expect(card(canvas)).toBeNull()
    await expect(
      canvas.getByRole('heading', { name: 'My Resumes' })
    ).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Visit again' }))
    await expectNoCard(canvas)
  }
}

export const StaysOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    await waitFor(() => expect(card(canvas)).toBeVisible())
    await userEvent.click(canvas.getByRole('heading', { name: 'My Resumes' }))
    await userEvent.keyboard('{Escape}')
    await expect(card(canvas)).toBeVisible()
    await expect(localStorage.getItem(KEY)).toBeNull()
  }
}

export const Add: Story = {
  play: async ({ canvas, userEvent }) => {
    const link = await canvas.findByRole('link', { name: 'Add to Claude' })
    // Keeps the test page from opening the link.
    link.addEventListener('click', (event) => event.preventDefault())
    await userEvent.click(link)
    await expect(card(canvas)).toBeNull()
    await expect(localStorage.getItem(KEY)).toBe('1')
  }
}

export const AlreadyHidden: Story = {
  parameters: { hidden: true },
  play: async ({ canvas }) => {
    await expectNoCard(canvas)
    await expect(requests).toBe(0)
  }
}
export const Connected: Story = {
  parameters: { apiData: [{ clientId: CLAUDE }] },
  play: ({ canvas }) => expectNoCard(canvas)
}
export const OnlyClaudeCodeConnected: Story = {
  parameters: { apiData: [{ clientId: CLAUDE_CODE }] },
  play: Default.play
}
export const Loading: Story = {
  parameters: { apiLoading: true },
  play: ({ canvas }) => expectNoCard(canvas)
}
export const Failed: Story = {
  parameters: { apiError: true },
  play: ({ canvas }) => expectNoCard(canvas)
}
export const NoResumes: Story = {
  args: { show: false },
  play: ({ canvas }) => expectNoCard(canvas)
}
