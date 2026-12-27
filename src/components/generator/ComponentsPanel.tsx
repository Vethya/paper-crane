'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { componentsQuery, queryKeys } from '@/lib/queries'
import { Skeleton } from '@/components/ui/skeleton'

import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'
import { CloseIcon, ExternalLinkIcon, PlusIcon } from '@/components/ui/icons'
import { Button } from '@/components/ui/button'
import { SearchField } from '@/components/ui/search-field'
import { ComponentTypeTabs } from '@/components/resume-components/ComponentTypeTabs'
import { cn } from '@/lib/utils'
import { toast } from '@/components/ui/sonner'
import { ComponentCard } from '@/components/resume-components/ComponentCard'
import { ComponentDetailsDialog } from '@/components/resume-components/ComponentDetailsDialog'
import { ComponentEditorDialog } from '@/components/resume-components/ComponentEditorDialog'
import { componentInsertFocusAtom } from '@/atoms/resumeComponents'
import { activeSectionSetterAtom } from '@/atoms/activeSection'
import { formDataAtom, formSetValueAtom } from '@/atoms/formData'
import {
  componentMatchesSearch,
  componentMeta,
  getRequiredValue,
  isComponentType,
  type ResumeComponent,
  type ResumeComponentContent,
  type ResumeComponentType
} from '@/lib/resumeComponents'
import {
  FORM_ITEM_DROP,
  FORM_ITEM_HOVER,
  formItemDrag,
  type FormItemDropDetail
} from '@/lib/formItemDrop'

const EMPTY_COMPONENTS: ResumeComponent[] = []

interface ComponentsPanelProps {
  activeType: ResumeComponentType
  onActiveTypeChange: (type: ResumeComponentType) => void
  onClose: () => void
  variant?: 'panel' | 'sheet'
}

export function ComponentsPanel({
  activeType,
  onActiveTypeChange,
  onClose,
  variant = 'panel'
}: ComponentsPanelProps) {
  const client = useQueryClient()
  const account = useQueryAccount()
  const request = useQuery(componentsQuery(account))
  const components = request.data ?? EMPTY_COMPONENTS
  const loading = request.isPending
  const error = request.isError
  const [query, setQuery] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [details, setDetails] = useState<ResumeComponent | null>(null)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [dropActive, setDropActive] = useState(false)
  const dropZoneRef = useRef<HTMLDivElement>(null)
  const formData = useAtomValue(formDataAtom)
  const formSetValue = useAtomValue(formSetValueAtom)
  const setFocusRequest = useSetAtom(componentInsertFocusAtom)
  const changeFormSection = useAtomValue(activeSectionSetterAtom)

  async function refreshComponents() {
    await client.cancelQueries({ queryKey: queryKeys.components(account) })
    await client.invalidateQueries({ queryKey: queryKeys.components(account) })
  }

  useEffect(() => {
    if (!highlightedId) return
    const timeout = window.setTimeout(() => setHighlightedId(null), 3000)
    return () => window.clearTimeout(timeout)
  }, [highlightedId])

  const isPanel = variant === 'panel'
  const draggingItem = useSyncExternalStore(
    formItemDrag.subscribe,
    formItemDrag.get,
    () => false
  )

  const activeComponents = components
    .filter((component) => component.type === activeType)
    .filter((component) => componentMatchesSearch(component, query))

  function addToResume(component: ResumeComponent) {
    if (!formSetValue) return
    const current = formData?.[component.type] ?? []
    const next = [...current, structuredClone(component.content)] as never
    const index = current.length
    formSetValue(component.type, next, {
      shouldDirty: true,
      shouldValidate: true
    })
    changeFormSection?.(component.type)
    setFocusRequest({ type: component.type, index, nonce: Date.now() })
    toast.success('Component added to resume.')
  }

  async function saveComponent(content: ResumeComponentContent) {
    const res = await fetch('/api/components', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: activeType, content })
    })
    const data = await res.json().catch(() => null)

    if (res.status === 409) {
      setHighlightedId(data?.duplicateId)
      throw new Error('That component is already saved.')
    }
    if (!res.ok) {
      throw new Error(data?.error ?? 'Unable to save component.')
    }

    await refreshComponents()
    setHighlightedId(data?._id)
    toast.success('Component created.')
  }

  // Form items are dragged with the pointer, so they arrive as these events
  // from lib/formItemDrop, not as HTML5 drops.
  useEffect(() => {
    const zone = dropZoneRef.current
    if (!zone) return
    const hover = (event: Event) =>
      setDropActive((event as CustomEvent<boolean>).detail)
    const drop = (event: Event) =>
      void saveFormItem((event as CustomEvent<FormItemDropDetail>).detail)
    zone.addEventListener(FORM_ITEM_HOVER, hover)
    zone.addEventListener(FORM_ITEM_DROP, drop)
    return () => {
      zone.removeEventListener(FORM_ITEM_HOVER, hover)
      zone.removeEventListener(FORM_ITEM_DROP, drop)
    }
  })

  async function saveFormItem(parsed: { type?: unknown; content?: unknown }) {
    setDropActive(false)
    if (!isComponentType(parsed.type)) return
    const data = {
      type: parsed.type,
      content: parsed.content as ResumeComponentContent
    }

    if (!getRequiredValue(data.type, data.content as Record<string, unknown>)) {
      toast.error(
        `${componentMeta[data.type].label} needs ${componentMeta[data.type].requiredFieldLabel} before saving.`
      )
      return
    }

    const res = await fetch('/api/components', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: data.type, content: data.content })
    })
    const body = await res.json().catch(() => null)

    if (res.status === 409) {
      setHighlightedId(body?.duplicateId)
      onActiveTypeChange(data.type)
      await refreshComponents()
      toast.error('That component is already saved.')
      return
    }
    if (!res.ok) {
      toast.error(body?.error ?? 'Unable to save component.')
      return
    }

    await refreshComponents()
    setHighlightedId(body?._id)
    onActiveTypeChange(data.type)
    toast.success('Form item saved as component.')
  }

  const content = (
    <div
      ref={dropZoneRef}
      data-form-item-drop={isPanel || undefined}
      className="relative flex h-full min-h-0 flex-col p-4 duration-300 ease-smooth animate-in fade-in-0 slide-in-from-right-4 motion-reduce:animate-none sm:p-[1.125rem]"
    >
      <div className="flex shrink-0 items-center gap-1">
        <h2 className="mr-auto text-lg font-bold tracking-tight text-white">
          Components
        </h2>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label={componentMeta[activeType].newLabel}
          onClick={() => setEditorOpen(true)}
        >
          <PlusIcon weight="bold" />
          New
        </Button>
        <Button asChild variant="ghost" size="icon">
          <Link
            href={`/components?type=${activeType}`}
            target="_blank"
            aria-label="Open the Components page"
            title="Open the Components page"
          >
            <ExternalLinkIcon />
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close components panel"
        >
          <CloseIcon />
        </Button>
      </div>
      <p className="mb-3.5 mt-1 shrink-0 text-[0.8125rem] text-slate-400">
        {isPanel
          ? 'Drag one into your resume, or drag an entry here to save it.'
          : 'Add saved pieces to this resume.'}
      </p>

      <SearchField
        placeholder="Search components"
        value={query}
        onChange={setQuery}
        className="shrink-0"
      />
      <ComponentTypeTabs
        components={request.data}
        active={activeType}
        onChange={onActiveTypeChange}
        className="my-2.5 shrink-0"
      />

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
        {loading && (
          <div
            role="status"
            aria-label="Loading components"
            aria-busy="true"
            className="space-y-2.5"
          >
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-28 w-full rounded-app-card" />
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="mb-4 text-sm text-red-400">
            Unable to {request.data ? 'refresh' : 'load'} components.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void request.refetch()}
            >
              Retry
            </button>
          </p>
        )}
        {!loading && !error && activeComponents.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No {componentMeta[activeType].pluralLabel.toLowerCase()}{' '}
            {query.trim() ? 'match your search.' : 'saved yet.'}
          </p>
        )}

        {!loading && activeComponents.length > 0 && (
          <div className="space-y-2.5">
            {activeComponents.map((component) => (
              <ComponentCard
                key={component._id}
                component={component}
                highlighted={highlightedId === component._id}
                mode="panel"
                draggable={isPanel}
                onOpen={setDetails}
                onAdd={addToResume}
                onDragStart={(item) => changeFormSection?.(item.type)}
              />
            ))}
          </div>
        )}
      </div>

      {isPanel && draggingItem && (
        <div
          className={cn(
            'pointer-events-none absolute inset-2.5 z-10 grid place-items-center rounded-app-button text-sm font-semibold ring-2 ring-inset transition-[background-color,box-shadow,color] duration-200 animate-in fade-in-0',
            dropActive
              ? 'bg-app-control/90 text-white ring-ring'
              : 'bg-app-surface/90 text-slate-400 ring-app-controlHover'
          )}
        >
          Drop here to save as component
        </div>
      )}

      <ComponentEditorDialog
        open={editorOpen}
        type={activeType}
        onOpenChange={setEditorOpen}
        onSave={saveComponent}
      />
      <ComponentDetailsDialog
        component={details}
        mode="panel"
        onOpenChange={(open) => !open && setDetails(null)}
        onAdd={addToResume}
      />
    </div>
  )

  if (variant === 'sheet') {
    return (
      <div className="fixed inset-0 z-40 bg-app-surface xl:hidden">
        {content}
      </div>
    )
  }

  return content
}
