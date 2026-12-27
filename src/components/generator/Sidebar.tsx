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
  className?: string
}

// The column of sections beside the form.
export function Sidebar({
  activeSection,
  componentsOpen = false,
  onComponentsToggle,
  onSectionChange,
  showComponents = false,
  className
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
      className={cn(
        'isolate flex min-h-0 min-w-0 flex-col gap-0.5 rounded-app-panel bg-app-surface p-[7px]',
        className
      )}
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
  // The id of that background. Each nav has its own.
  pill?: string
  // For a button that turns something on and off.
  pressed?: boolean
}

function NavButton({
  label,
  icon: Icon,
  active = false,
  pill = 'resume-section',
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
        <SlidingPill id={pill} className="-z-10 rounded-[1.1875rem]" />
      )}
      <span className="relative grid [&>*]:col-start-1 [&>*]:row-start-1 [&>*]:transition-opacity [&>*]:duration-200">
        <Icon size={20} className={cn(on && 'opacity-0')} />
        <Icon size={20} weight="fill" className={cn(!on && 'opacity-0')} />
      </span>
      <span className="relative">{label}</span>
    </button>
  )
}

// Room kept clear of an arrow when scrolling a tab into view.
const ARROW_SPACE = 40

// The same sections in a row that scrolls sideways, for narrow screens.
export function MobileNav({
  activeSection,
  componentsOpen = false,
  onComponentsToggle,
  onSectionChange,
  showComponents = false,
  className
}: NavProps) {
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

  const showActiveTab = useCallback(() => {
    const el = scrollerRef.current
    const tab = tabRefs.current[activeSection]
    if (!el || !tab) return
    const start = tab.offsetLeft - ARROW_SPACE
    const end = tab.offsetLeft + tab.offsetWidth + ARROW_SPACE - el.clientWidth
    if (start < el.scrollLeft) el.scrollTo({ left: start, behavior: 'smooth' })
    else if (end > el.scrollLeft) el.scrollTo({ left: end, behavior: 'smooth' })
  }, [activeSection])

  useEffect(showActiveTab, [showActiveTab])

  // Shows the tab again when CSS brings the row back, such as after a tablet is
  // turned. A hidden row cannot scroll, so it can miss a change of section., such as after a tablet is turned: a
  // hidden row cannot scroll, so it may have missed a change of section.
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    updateArrows()
    let hidden = !el.clientWidth
    const observer = new ResizeObserver(() => {
      if (hidden && el.clientWidth) showActiveTab()
      hidden = !el.clientWidth
      updateArrows()
    })
    observer.observe(el)
    window.addEventListener('resize', updateArrows)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateArrows)
    }
  }, [updateArrows, showActiveTab])

  const scrollByPage = (direction: -1 | 1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <nav
      aria-label="Resume sections"
      className={cn(
        'relative isolate shrink-0 overflow-hidden rounded-app-panel bg-app-surface',
        className
      )}
    >
      <div
        ref={scrollerRef}
        onScroll={updateArrows}
        className="relative flex gap-0.5 overflow-x-auto p-[7px] [scrollbar-width:none]"
      >
        {[...PINNED, ...sections.map(navSection)].map((section) => (
          <NavButton
            key={section}
            {...SECTIONS[section]}
            active={activeSection === section}
            pill="resume-tab"
            onClick={() => onSectionChange(section)}
            ref={(node) => {
              tabRefs.current[section] = node
            }}
          />
        ))}
        <NavButton
          label="Reorder"
          icon={ReorderIcon}
          onClick={() => setOrderOpen(true)}
        />
        {showComponents && (
          <NavButton
            label="Components"
            icon={ComponentsIcon}
            pressed={componentsOpen}
            onClick={onComponentsToggle}
          />
        )}
      </div>
      <SectionOrderDialog open={orderOpen} onOpenChange={setOrderOpen} />

      {canScrollLeft && (
        <ScrollArrow direction="left" onClick={() => scrollByPage(-1)} />
      )}
      {canScrollRight && (
        <ScrollArrow direction="right" onClick={() => scrollByPage(1)} />
      )}
    </nav>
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
        'pointer-events-none absolute inset-y-0 flex items-center px-1',
        isLeft
          ? 'left-0 bg-gradient-to-r from-app-surface from-60% to-transparent pr-4'
          : 'right-0 bg-gradient-to-l from-app-surface from-60% to-transparent pl-4'
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={`Scroll sections ${direction}`}
        className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-app-control hover:text-white"
      >
        <Icon className="h-4 w-4" />
      </button>
    </div>
  )
}
