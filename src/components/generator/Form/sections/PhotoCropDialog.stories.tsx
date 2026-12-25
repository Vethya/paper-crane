import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useEffect, useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { PhotoCropDialog } from './PhotoCropDialog'

type Props = Pick<
  React.ComponentProps<typeof PhotoCropDialog>,
  'saving' | 'onCancel' | 'onSave'
> & { width: number; height: number; fill?: string }

function Cropper({ width, height, fill, ...props }: Props) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')!
    const sky = context.createLinearGradient(0, 0, width, height)
    sky.addColorStop(0, '#7dd3fc')
    sky.addColorStop(1, '#c2410c')
    context.fillStyle = fill ?? sky
    context.fillRect(0, 0, width, height)
    const loaded = new Image()
    loaded.src = canvas.toDataURL()
    void loaded.decode().then(() => setImage(loaded))
  }, [width, height, fill])
  return image && <PhotoCropDialog image={image} {...props} />
}

const meta = {
  component: Cropper,
  args: {
    width: 800,
    height: 600,
    saving: false,
    onCancel: fn(),
    onSave: fn()
  }
} satisfies Meta<typeof Cropper>
export default meta
type Story = StoryObj<typeof meta>

const dialog = async () => {
  const element = await within(document.body).findByRole('dialog')
  await waitFor(() => expect(element).toBeVisible())
  return within(element)
}

export const SavesLargestSquare: Story = {
  play: async ({ args, userEvent }) => {
    const { getByRole } = await dialog()
    await userEvent.click(getByRole('button', { name: 'Save photo' }))
    await expect(args.onSave).toHaveBeenCalledWith({
      unit: 'px',
      x: 100,
      y: 0,
      width: 600,
      height: 600
    })
  }
}

export const KeyboardResize: Story = {
  play: async ({ args, userEvent }) => {
    const { getByLabelText, getByRole } = await dialog()
    getByLabelText(/south east drag handle/i).focus()
    await userEvent.keyboard('{Shift>}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}')
    await userEvent.click(getByRole('button', { name: 'Save photo' }))
    const [area] = (args.onSave as ReturnType<typeof fn>).mock.calls[0]
    // The opposite corner stays put, and the shape stays square.
    await expect(area.x).toBeCloseTo(100, 0)
    await expect(area.y).toBeCloseTo(0, 0)
    await expect(area.width).toBeLessThan(590)
    await expect(area.width).toBeCloseTo(area.height, 0)
  }
}

export const Cancel: Story = {
  play: async ({ args, userEvent }) => {
    const { getByRole } = await dialog()
    await userEvent.click(getByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalledOnce()
    await expect(args.onSave).not.toHaveBeenCalled()
  }
}

export const SameSizeForEveryPhoto: Story = {
  play: async ({ args, mount }) => {
    const heights: number[] = []
    for (const [width, height] of [
      [900, 1200],
      [600, 600],
      [1600, 900],
      [64, 64]
    ]) {
      await mount(
        <Cropper key={width} {...args} width={width} height={height} />
      )
      const { getByAltText } = await dialog()
      const photo = getByAltText('Photo to crop') as HTMLImageElement
      await expect(photo.naturalWidth).toBe(width)
      await expect(photo.width / photo.height).toBeCloseTo(width / height, 1)
      heights.push(photo.closest<HTMLElement>('[role=dialog]')!.offsetHeight)
    }
    await expect(new Set(heights).size).toBe(1)
  }
}

export const Light: Story = { globals: { theme: 'light' } }
// The guides must stay visible on photos of any color.
export const WhitePhoto: Story = { args: { fill: 'white' } }
export const BlackPhoto: Story = { args: { fill: 'black' } }
export const GreyPhoto: Story = { args: { fill: 'grey' } }
export const Saving: Story = { args: { saving: true } }
export const Panorama: Story = { args: { width: 3000, height: 150 } }
export const Tall: Story = { args: { width: 400, height: 2400 } }
export const TinyImage: Story = { args: { width: 40, height: 30 } }
