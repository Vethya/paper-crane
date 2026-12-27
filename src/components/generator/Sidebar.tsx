'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps
} from 'react'
import {
  AwardsIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ComponentsIcon,
  EducationIcon,
  ProfileIcon,
  ProjectsIcon,
  ReorderIcon,
  SkillsIcon,
  TemplatesIcon,
  WorkIcon,
  type AppIcon
} from '@/components/ui/icons'
import { SectionOrderDialog, useSectionOrder } from './SectionOrderDialog'
import { navSection, type SectionId } from '@/lib/sectionOrder'
import { DragHint, SortableList } from '@/components/ui/sortable-list'
import { SlidingPill } from '@/components/ui/sliding-pill'
import { cn } from '@/lib/utils'

const SECTIONS: Record<string, { label: string; icon: AppIcon }> = {
  templates: { label: 'Templates', icon: TemplatesIcon },
  basics: { label: 'Profile', icon: ProfileIcon },
  education: { label: 'Education', icon: EducationIcon },
  work: { label: 'Work', icon: WorkIcon },
  skills: { label: 'Skills', icon: SkillsIcon },
  projects: { label: 'Projects', icon: ProjectsIcon },
  awards: { label: 'Awards', icon: AwardsIcon }
}
export const validSections = new Set(Object.keys(SECTIONS))

// Templates and Profile stay pinned; the rest follow the resume's order.
const PINNED = ['templates', 'basics']

interface NavProps {
  activeSection: string
  componentsOpen?: boolean
  onComponentsToggle?: () => void
  onSectionChange: (section: string) => void
  showComponents?: boolean
}

// The column of sections beside the form.
export function Sidebar({
  activeSection,
  componentsOpen = false,
  onComponentsToggle,
  onSectionChange,
  showComponents = false
}: NavProps) {
  const { sections, move, canReorder } = useSectionOrder()
  const [orderOpen, setOrderOpen] = useState(false)

  const sectionButton = (section: string) => (
    <NavButton
      {...SECTIONS[section]}
      active={activeSection === section}
      onClick={() => onSectionChange(section)}
    />
  )

  return (
    <nav
      aria-label="Resume sections"
      className="isolate flex min-h-0 min-w-0 flex-col gap-0.5 rounded-app-panel bg-app-surface p-[7px]"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto [scrollbar-width:none]">
        {PINNED.map((section) => (
          <div key={section}>{sectionButton(section)}</div>
        ))}
        <SortableList
          ids={sections}
          disabled={!canReorder}
          dragAnywhere
          onMove={(from, to) => move(sections[from], to > from ? to + 1 : to)}
          className="flex flex-col gap-0.5"
          itemClassName="rounded-[1.1875rem] data-[dragging]:z-10 data-[dragging]:bg-app-controlHover [&[data-dragging]_button]:cursor-grabbing"
        >
          {(id) => (
            <DragHint side="right">
              {sectionButton(navSection(id as SectionId))}
            </DragHint>
          )}
        </SortableList>
        {/* For keyboards and touch screens. With a mouse, sections are dragged. */}
        <NavButton
          label="Reorder"
          icon={ReorderIcon}
          onClick={() => setOrderOpen(true)}
          className="[@media(hover:hover)]:[&:not(:focus-visible)]:h-0 [@media(hover:hover)]:[&:not(:focus-visible)]:opacity-0 [&:not(:focus-visible)]:overflow-hidden"
        />
      </div>
      <SectionOrderDialog open={orderOpen} onOpenChange={setOrderOpen} />
      {showComponents && (
        <NavButton
          label="Components"
          icon={ComponentsIcon}
          pressed={componentsOpen}
          onClick={onComponentsToggle}
        />
      )}
    </nav>
  )
}

interface NavButtonProps extends ComponentProps<'button'> {
  label: string
  icon: AppIcon
  // The section now open. One at a time, so its background slides over.
  active?: boolean
  // For a button that turns something on and off.
  pressed?: boolean
}

function NavButton({
  label,
  icon: Icon,
  active = false,
  pressed,
  className,
  ...props
}: NavButtonProps) {
  const on = active || pressed
  return (
    <button
      type="button"
      aria-current={active || undefined}
      aria-pressed={pressed}
      className={cn(
        'relative flex h-16 min-w-[4.75rem] shrink-0 flex-col items-center justify-center gap-1 rounded-[1.1875rem] px-[11px] text-xs font-semibold transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring xl:h-[3.5625rem] xl:w-full xl:px-0',
        on ? 'text-white' : 'text-slate-400',
        pressed && 'bg-app-control',
        className
      )}
      {...props}
    >
      {active && (
        <SlidingPill
          id="resume-section"
          className="-z-10 rounded-[1.1875rem]"
        />
      )}
      <span className="relative grid [&>*]:col-start-1 [&>*]:row-start-1 [&>*]:transition-opacity [&>*]:duration-200">
        <Icon size={20} className={cn(on && 'opacity-0')} />
        <Icon size={20} weight="fill" className={cn(!on && 'opacity-0')} />
      </span>
      <span className="relative">{label}</span>
    </button>
  )
}

interface MobileNavProps {
  activeSection: string
  onSectionChange: (section: string) => void
}

// Room kept clear of an arrow when scrolling a tab into view.
const ARROW_SPACE = 40

export function MobileNav({ activeSection, onSectionChange }: MobileNavProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [orderOpen, setOrderOpen] = useState(false)
  const { sections } = useSectionOrder()

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 1)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    updateArrows()
    const observer = new ResizeObserver(updateArrows)
    observer.observe(el)
    window.addEventListener('resize', updateArrows)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateArrows)
    }
  }, [updateArrows])

  useEffect(() => {
    const el = scrollerRef.current
    const tab = tabRefs.current[activeSection]
    if (!el || !tab) return
    const start = tab.offsetLeft - ARROW_SPACE
    const end = tab.offsetLeft + tab.offsetWidth + ARROW_SPACE - el.clientWidth
    if (start < el.scrollLeft) el.scrollTo({ left: start, behavior: 'smooth' })
    else if (end > el.scrollLeft) el.scrollTo({ left: end, behavior: 'smooth' })
  }, [activeSection])

  const scrollByPage = (direction: -1 | 1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <div
        ref={scrollerRef}
        onScroll={updateArrows}
        className="relative flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {[...PINNED, ...sections.map(navSection)].map((section) => (
          <button
            key={section}
            ref={(node) => {
              tabRefs.current[section] = node
            }}
            type="button"
            onClick={() => onSectionChange(section)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-app-button px-3.5 py-2 text-sm font-medium transition-colors',
              activeSection === section
                ? 'bg-app-control text-white'
                : 'text-slate-400 hover:bg-app-hover hover:text-white'
            )}
          >
            {SECTIONS[section].label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOrderOpen(true)}
          aria-label="Reorder sections"
          className="flex shrink-0 items-center gap-1.5 rounded-app-button px-3.5 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-app-hover hover:text-white"
        >
          <ReorderIcon className="h-4 w-4" aria-hidden="true" />
          Reorder
        </button>
      </div>
      <SectionOrderDialog open={orderOpen} onOpenChange={setOrderOpen} />

      {canScrollLeft && (
        <ScrollArrow direction="left" onClick={() => scrollByPage(-1)} />
      )}
      {canScrollRight && (
        <ScrollArrow direction="right" onClick={() => scrollByPage(1)} />
      )}
    </div>
  )
}

function ScrollArrow({
  direction,
  onClick
}: {
  direction: 'left' | 'right'
  onClick: () => void
}) {
  const isLeft = direction === 'left'
  const Icon = isLeft ? ChevronLeftIcon : ChevronRightIcon

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-y-0 flex items-center pb-1',
        isLeft
          ? 'left-0 bg-gradient-to-r from-app-background from-60% to-transparent pr-4'
          : 'right-0 bg-gradient-to-l from-app-background from-60% to-transparent pl-4'
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={`Scroll sections ${direction}`}
        className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-app-hover hover:text-white"
      >
        <Icon className="h-4 w-4" />
      </button>
    </div>
  )
}
