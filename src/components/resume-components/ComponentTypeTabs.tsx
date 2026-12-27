import {
  componentMeta,
  componentTypes,
  type ResumeComponent,
  type ResumeComponentType
} from '@/lib/resumeComponents'
import { cn } from '@/lib/utils'
import { SlidingPill } from '@/components/ui/sliding-pill'

interface ComponentTypeTabsProps {
  // Missing until loaded, so no wrong counts show.
  components?: ResumeComponent[]
  active: ResumeComponentType
  onChange: (type: ResumeComponentType) => void
  className?: string
}

export function ComponentTypeTabs({
  components,
  active,
  onChange,
  className
}: ComponentTypeTabsProps) {
  return (
    <div
      role="group"
      aria-label="Component type"
      className={cn(
        'flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-full bg-app-surfaceElevated p-1 [scrollbar-width:none]',
        className
      )}
    >
      {componentTypes.map((type) => (
        <button
          key={type}
          type="button"
          aria-pressed={active === type}
          onClick={(event) => {
            onChange(type)
            event.currentTarget.scrollIntoView({
              block: 'nearest',
              inline: 'nearest'
            })
          }}
          className={cn(
            'relative h-[2.375rem] shrink-0 rounded-full px-3.5 text-sm font-semibold transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-[1.875rem]',
            active === type ? 'text-white' : 'text-slate-400'
          )}
        >
          {active === type && <SlidingPill id="component-type" />}
          <span className="relative">
            {componentMeta[type].pluralLabel}
            <span className="ml-1.5 text-xs tabular-nums">
              {components?.filter((item) => item.type === type).length}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
