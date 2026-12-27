'use client'

import { useEffect, useRef, useState } from 'react'
import {
  CollapsibleFormItem,
  CollapsibleFormItemSummary
} from '@/components/generator/Form/sections/CollapsibleFormItem'
import { FormItemDropZone } from '@/components/generator/Form/sections/FormItemDropZone'
import { ComponentCard } from '@/components/resume-components/ComponentCard'
import { ComponentTypeTabs } from '@/components/resume-components/ComponentTypeTabs'
import { Button } from '@/components/ui/button'
import {
  CloseIcon,
  CursorIcon,
  ExternalLinkIcon,
  PlusIcon
} from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchField } from '@/components/ui/search-field'
import { SortableGroup, SortableItem } from '@/components/ui/sortable-list'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import {
  componentTypes,
  getEmptyComponentContent,
  type ResumeComponent
} from '@/lib/resumeComponents'
import { cn } from '@/lib/utils'
import { startDemo, type DemoStep } from './componentsDemoMotion'
import { currentJobs, newJob, savedJobs } from './landingData'

const savedComponents = savedJobs.map(
  (content): ResumeComponent<'work'> => ({
    _id: content.company,
    type: 'work',
    content
  })
)

// The tabs count these. Only the Work tab shows its cards.
const otherCounts = { education: 1, work: 0, skills: 3, projects: 4, awards: 1 }
const allComponents: ResumeComponent[] = [
  ...savedComponents,
  ...componentTypes.flatMap((type) =>
    Array.from({ length: otherCounts[type] }, (_, index) => ({
      _id: `${type}-${index}`,
      type,
      content: getEmptyComponentContent(type)
    }))
  )
]

const noop = () => {}

/**
 * Plays a saved job going into a resume, built from the editor's own parts.
 * With a mouse the job is dragged. On phones the editor has an Add button
 * instead, so there it is a tap.
 */
export function ComponentsDemo() {
  const demo = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<DemoStep>('rest')
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  // The positions are in pixels, so a new width starts the animation again.
  const [width, setWidth] = useState(0)
  const phone = useMediaQuery('(max-width: 767px)')
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const still = paused || reducedMotion

  useEffect(() => {
    const element = demo.current
    if (!element) return

    const onScreen = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.35 }
    )
    const size = new ResizeObserver(() => setWidth(element.offsetWidth))
    onScreen.observe(element)
    size.observe(element)
    return () => {
      onScreen.disconnect()
      size.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!demo.current || !width || !(visible || still)) return
    return startDemo(demo.current, { phone, still, onStep: setStep })
  }, [width, visible, still, phone])

  const added = step === 'added' || step === 'opened'
  const lifted = step === 'lifted' || step === 'over'
  const jobs = added ? [...currentJobs, newJob] : currentJobs

  return (
    <>
      <div
        ref={demo}
        role="img"
        aria-label={`Animation of the Paper Crane editor. A saved job, ${newJob.company}, goes from the Components panel into the Work Experience section, where it opens as a new entry.`}
        className="relative h-[53rem] select-none text-sm md:h-[49.375rem]"
      >
        <div
          inert
          className="grid h-full gap-2.5 max-md:grid-rows-[minmax(0,1.7fr)_minmax(0,1fr)] md:grid-cols-2"
        >
          <div className="overflow-hidden rounded-app-panel bg-app-surface p-4 sm:px-[1.375rem] sm:pt-6">
            <h3 className="mb-[1.1875rem] text-2xl font-bold tracking-tight sm:text-xl">
              Your Work Experience
            </h3>
            <Field label="Section Heading" className="mb-4 max-md:hidden" />
            <SortableGroup ids={jobs.map((job) => job.company)} onMove={noop}>
              {jobs.map((job) => (
                <SortableItem key={job.company} id={job.company} plain>
                  <FormItemDropZone active={false} />
                  <div data-demo={job === newJob ? 'entry' : undefined}>
                    <CollapsibleFormItem
                      sortable
                      isExpanded={job === newJob && step === 'opened'}
                      onToggle={noop}
                      summary={
                        <CollapsibleFormItemSummary
                          title={job.company}
                          detail={`${job.position} - ${job.location}`}
                        />
                      }
                    >
                      <JobFields job={job} />
                    </CollapsibleFormItem>
                  </div>
                </SortableItem>
              ))}
            </SortableGroup>
            <div data-demo="slot">
              <FormItemDropZone active={step === 'over'} />
            </div>
            <Button variant="secondary" className="mt-1 w-full">
              <PlusIcon />
              Add Work Experience
            </Button>
          </div>

          <div className="overflow-hidden rounded-app-panel bg-app-surface p-4 sm:p-[1.125rem]">
            <div className="flex items-center gap-1">
              <h3 className="mr-auto text-lg font-bold tracking-tight">
                Components
              </h3>
              <Button variant="secondary" size="sm">
                <PlusIcon />
                New
              </Button>
              <Button variant="ghost" size="icon" aria-label="Open">
                <ExternalLinkIcon />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Close">
                <CloseIcon />
              </Button>
            </div>
            <p className="mb-3.5 mt-1 text-[0.8125rem] text-slate-400">
              {phone
                ? 'Add saved pieces to this resume.'
                : 'Drag one into your resume, or drag an entry here to save it.'}
            </p>
            <SearchField
              placeholder="Search components"
              value=""
              onChange={noop}
              className="max-md:hidden"
            />
            <ComponentTypeTabs
              components={allComponents}
              active="work"
              onChange={noop}
              className="my-2.5"
            />
            <div className="space-y-2.5">
              {savedComponents.map((component, index) => (
                <div
                  key={component._id}
                  data-demo={index === 0 ? 'card' : undefined}
                  className={cn(
                    'transition-opacity',
                    index === 0 && lifted && 'opacity-40'
                  )}
                >
                  <ComponentCard
                    component={component}
                    mode="panel"
                    draggable={!phone}
                    onOpen={noop}
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            data-demo="ghost"
            className="absolute left-0 top-0 z-10 opacity-0 [&>article]:bg-app-control [&>article]:shadow-app-pop"
          >
            <ComponentCard
              component={savedComponents[0]}
              mode="panel"
              onOpen={noop}
            />
          </div>
          <div
            data-demo="pointer"
            className="absolute left-0 top-0 z-20 opacity-0"
          >
            {phone ? (
              <span className="-ml-[1.0625rem] -mt-[1.0625rem] block size-[2.125rem] rounded-full bg-white/35 ring-2 ring-app-background" />
            ) : (
              <CursorIcon
                size={26}
                className="text-[#111] [filter:drop-shadow(0_0_1px_#fff)_drop-shadow(0_0_1px_#fff)_drop-shadow(0_2px_4px_rgb(0_0_0/0.35))]"
              />
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-sm text-slate-400">Sign in to save components.</p>
        {!reducedMotion && (
          <Button variant="secondary" onClick={() => setPaused(!paused)}>
            {paused ? 'Play animation' : 'Pause animation'}
          </Button>
        )}
      </div>
    </>
  )
}

function JobFields({ job }: { job: typeof newJob }) {
  return (
    <div className="grid grid-cols-2 gap-x-[0.6875rem] gap-y-3.5">
      <Field label="Company name" value={job.company} className="col-span-2" />
      <Field label="Location" value={job.location} />
      <Field label="Position" value={job.position} />
      <Field
        label="Start Date"
        value={job.startDate}
        className="max-md:hidden"
      />
      <Field label="End Date" value={job.endDate} className="max-md:hidden" />
      <Field
        label="Job Responsibilities"
        value={job.highlights[0]}
        className="col-span-2 max-md:hidden"
      />
    </div>
  )
}

function Field({
  label,
  value,
  className
}: {
  label: string
  value?: string
  className?: string
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5">{label}</Label>
      <Input readOnly value={value ?? ''} placeholder="Work" />
    </div>
  )
}
