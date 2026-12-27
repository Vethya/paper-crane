import type { CSSProperties } from 'react'
import Link from 'next/link'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'

const MAX_NAMES = 3

interface TagStripProps {
  href: string
  tags: { name: string; color: string }[]
}

/**
 * The tag colors along a card's bottom edge. --open goes from 0 to 1 when the
 * card (group/card) is hovered or focused, which makes room for the names.
 * Touch screens cannot hover, so there it stays open.
 *
 * It clips itself to the card's shape: a browser can drop a parent's corner
 * clipping for a frame while the card animates, and the ends would poke out.
 */
export function TagStrip({ href, tags }: TagStripProps) {
  const named = tags.slice(0, MAX_NAMES)
  const rest = tags.slice(MAX_NAMES)
  const slices = rest.map(
    ({ color }, i) =>
      `${color} ${(i / rest.length) * 100}% ${((i + 1) / rest.length) * 100}%`
  )

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] [--open:0] [clip-path:inset(0_round_1.375rem)] group-focus-within/card:[--open:1] group-hover/card:[--open:1] [@media(hover:none)]:[--open:1]"
    >
      <div className="absolute inset-x-0 bottom-0 flex h-[calc(5px+14px*var(--open))] gap-0.5 text-center text-[11.5px] font-semibold leading-[19px] transition-[height] duration-500 ease-spring motion-reduce:transition-none [@media(hover:none)]:h-6 [@media(hover:none)]:leading-6">
        {named.map(({ name, color }) => (
          <span
            key={name}
            // Longer names get more of the width when open, plus some for the
            // space around them.
            style={
              {
                backgroundColor: color,
                '--grow': Math.min(16, Math.max(5, name.length)) + 2
              } as CSSProperties
            }
            className="min-w-0 basis-0 overflow-hidden transition-[flex-grow] duration-300 motion-reduce:transition-none [flex-grow:calc(1+var(--grow)*var(--open))]"
          >
            <span className="block truncate px-[5px] text-[#111] opacity-[var(--open)] transition-opacity motion-reduce:transition-none">
              {name}
            </span>
          </span>
        ))}
        {rest.length > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href={href}
                tabIndex={-1}
                style={
                  {
                    backgroundImage: `linear-gradient(90deg, ${slices.join(', ')})`,
                    '--rest': rest.length
                  } as CSSProperties
                }
                className="min-w-[calc(37px*var(--open))] basis-0 transition-[flex-grow,min-width] duration-300 motion-reduce:transition-none [flex-grow:calc(var(--rest)*(1-var(--open)))] group-hover/card:pointer-events-auto"
              >
                <span className="block h-full bg-app-controlHover text-white opacity-[var(--open)] transition-opacity motion-reduce:transition-none">
                  +{rest.length}
                </span>
              </Link>
            </TooltipTrigger>
            <TooltipContent className="grid gap-1.5">
              {tags.map(({ name, color }) => (
                <span key={name} className="flex items-center gap-[7px]">
                  <i
                    className="size-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {name}
                </span>
              ))}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  )
}
