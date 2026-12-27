import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fireEvent, screen, spyOn, waitFor } from 'storybook/test'
import {
  applyTheme,
  getStoredTheme,
  isThemeFading
} from '@/components/theme/ThemeProvider'
import { AccountMenu } from './AccountMenu'

const meta = {
  component: AccountMenu,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="flex h-72 w-52 items-end">
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof AccountMenu>
export default meta
type Story = StoryObj<typeof meta>

export const Avatar: Story = {}
export const Row: Story = {
  args: { row: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Jordan Diaz')).toBeVisible()
  }
}
export const SignedOut: Story = {
  parameters: { session: { data: null, isPending: false } }
}

export const OpensConnectedApps: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Connected apps' })
    )
    const dialog = await screen.findByRole('dialog', { name: 'Connected apps' })
    await waitFor(() => expect(dialog).toBeVisible())
  }
}

export const AsksBeforeLoggingOut: Story = {
  args: { row: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Log out' })
    )
    const dialog = await screen.findByRole('dialog', { name: 'Log out?' })
    await waitFor(() => expect(dialog).toBeVisible())
  }
}

export const FadesBetweenThemes: Story = {
  args: { row: true },
  globals: { theme: 'dark' },
  beforeEach: async () => {
    // A fade from the story before would swallow the first click.
    await waitFor(() => expect(isThemeFading()).toBe(false))
    const theme = getStoredTheme()
    applyTheme('dark')
    return () => applyTheme(theme)
  },
  play: async ({ canvas, userEvent }) => {
    const fade = spyOn(document, 'startViewTransition')
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Light mode' })
    )
    await waitFor(() =>
      expect(document.documentElement).not.toHaveClass('dark')
    )
    await expect(fade).toHaveBeenCalledOnce()
    await expect(getStoredTheme()).toBe('light')
    await screen.findByRole('menuitem', { name: 'Dark mode' })
    await expect(screen.getByRole('menu')).toHaveAttribute('data-state', 'open')

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  }
}

export const SwitchesAtOnceWithReducedMotion: Story = {
  ...FadesBetweenThemes,
  play: async ({ canvas, userEvent }) => {
    const fade = spyOn(document, 'startViewTransition')
    const match = window.matchMedia.bind(window)
    spyOn(window, 'matchMedia').mockImplementation((query) =>
      query.includes('reduced-motion')
        ? ({ ...match(query), matches: true } as MediaQueryList)
        : match(query)
    )
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Light mode' })
    )
    await expect(document.documentElement).not.toHaveClass('dark')
    await expect(fade).not.toHaveBeenCalled()
    await screen.findByRole('menuitem', { name: 'Dark mode' })
    await expect(screen.getByRole('menu')).toHaveAttribute('data-state', 'open')

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  }
}

export const StaysOpenWhenClickedDuringTheFade: Story = {
  ...FadesBetweenThemes,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Jordan Diaz/ }))
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Light mode' })
    )
    // The browser sends clicks to the page while the fade covers it.
    await expect(isThemeFading()).toBe(true)
    await fireEvent.pointerDown(document.documentElement)
    await waitFor(() => expect(isThemeFading()).toBe(false))
    await screen.findByRole('menuitem', { name: 'Dark mode' })
    await expect(screen.getByRole('menu')).toHaveAttribute('data-state', 'open')

    await fireEvent.pointerDown(document.documentElement)
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  }
}
