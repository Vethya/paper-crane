import { getImageProps } from 'next/image'

interface ThemedImageProps {
  // Loads /landing/<name>-light.webp or /landing/<name>-dark.webp.
  name: string
  alt: string
  width: number
  height: number
  sizes: string
  priority?: boolean
  className?: string
}

// A picture with a light and a dark version. The landing page's theme is always
// the device's, so the browser can pick one by itself and load only that one.
export function ThemedImage({ name, className, ...options }: ThemedImageProps) {
  const [light, dark] = ['light', 'dark'].map(
    (theme) =>
      getImageProps({ ...options, src: `/landing/${name}-${theme}.webp` }).props
  )

  return (
    <picture>
      <source
        media="(prefers-color-scheme: dark)"
        srcSet={dark.srcSet}
        sizes={dark.sizes}
      />
      <img {...light} alt={options.alt} className={className} />
    </picture>
  )
}
