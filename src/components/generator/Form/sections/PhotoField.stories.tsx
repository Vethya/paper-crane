import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useHydrateAtoms } from 'jotai/utils'
import { expect } from 'storybook/test'
import { loadedResumeIdAtom, resumePhotoAtom } from '@/atoms/resume'
import { FormFixture } from '@/stories/fixtures/FormFixture'
import { fullResume } from '@/stories/fixtures/resume'
import { PhotoField } from './PhotoField'

function Field({ template, photo }: { template: number; photo: boolean }) {
  useHydrateAtoms([
    [loadedResumeIdAtom, 'jordan'],
    [resumePhotoAtom, photo ? '/templates/previews/template1.png' : null]
  ] as const)
  return (
    <FormFixture values={{ ...fullResume, selectedTemplate: template }}>
      {/* The form panel's background, so contrast checks match the app. */}
      <div className="bg-app-surface p-6">
        <PhotoField />
      </div>
    </FormFixture>
  )
}

const meta = {
  component: Field,
  args: { template: 1, photo: true },
  parameters: { nextjs: { navigation: { query: { id: 'jordan' } } } }
} satisfies Meta<typeof Field>
export default meta
type Story = StoryObj<typeof meta>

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
  args: { photo: false },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Add photo' })
    ).toBeVisible()
    await expect(canvas.queryByText(notice)).toBeNull()
  }
}

export const TemplateWithPhoto: Story = {
  args: { template: 10 },
  play: async ({ canvas }) => {
    await expect(canvas.getByAltText('Your profile photo')).toBeVisible()
    await expect(canvas.queryByText(notice)).toBeNull()
  }
}
