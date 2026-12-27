import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, spyOn, waitFor } from 'storybook/test'
import { GeneratorSkeleton } from '@/components/generator/GeneratorLayout'
import GeneratorPage from './page'

const meta = {
  title: 'Generator/Page',
  component: GeneratorPage,
  parameters: {
    layout: 'fullscreen',
    nextjs: { navigation: { pathname: '/generator', query: { id: 'jordan' } } }
  }
} satisfies Meta<typeof GeneratorPage>
export default meta
type Story = StoryObj<typeof meta>

const desktop = { viewport: { value: 'desktop', isRotated: false } }
const phone = { viewport: { value: 'mobile1', isRotated: false } }

// In the first frame no code has measured the screen yet. Here a measurement
// always gives the wrong answer, so only CSS can choose the right layout.
function misreport(isDesktop: boolean) {
  const match = window.matchMedia.bind(window)
  spyOn(window, 'matchMedia').mockImplementation((query) =>
    query === '(min-width: 1280px)'
      ? ({
          matches: isDesktop,
          addEventListener() {},
          removeEventListener() {}
        } as unknown as MediaQueryList)
      : match(query)
  )
}

// The boxes of the menu, the form and the preview. A second menu would be a
// fourth box.
async function parts(root: HTMLElement) {
  const form = await waitFor(() => {
    const found = root.querySelector('form, [aria-label="Loading resume"]')
    expect(found).toBeVisible()
    return found!
  })
  const boxes = Array.from(form.parentElement!.parentElement!.children)
    .map((part) => part.getBoundingClientRect())
    .filter((box) => box.width > 0)
  await expect(boxes).toHaveLength(3)
  return boxes
}

const inColumns: Story['play'] = async ({ canvasElement }) => {
  await expect(window.innerWidth).toBeGreaterThanOrEqual(1280)
  const [nav, form, preview] = await parts(canvasElement)
  await expect(nav.height).toBeGreaterThan(nav.width)
  await expect(form.left).toBeGreaterThan(nav.right)
  await expect(preview.left).toBeGreaterThan(form.right)
  await expect(preview.top).toBe(form.top)
}

const stacked: Story['play'] = async ({ canvasElement }) => {
  const [nav, form, preview] = await parts(canvasElement)
  await expect(nav.width).toBeGreaterThan(nav.height)
  await expect(form.top).toBeGreaterThan(nav.bottom)
  await expect(preview.top).toBeGreaterThan(form.bottom)
}

// Regression: desktops showed the phone layout until an effect had run.
export const Desktop: Story = {
  globals: desktop,
  beforeEach: () => misreport(false),
  play: inColumns
}
export const Phone: Story = {
  globals: phone,
  beforeEach: () => misreport(true),
  play: stacked
}
export const LoadingDesktop: Story = {
  globals: desktop,
  render: () => <GeneratorSkeleton />,
  play: inColumns
}
export const LoadingPhone: Story = {
  globals: phone,
  // The page scrolls inside body, and a loading page has nothing to focus.
  parameters: { a11y: { test: 'todo' } },
  render: () => <GeneratorSkeleton />,
  play: stacked
}
