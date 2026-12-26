'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { componentsQuery, queryKeys } from '@/lib/queries'
import { CardSkeletons } from '@/components/library/CardSkeletons'

import { Suspense, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { PlusIcon } from '@/components/ui/icons'
import { toast } from '@/components/ui/sonner'
import { ComponentCard } from '@/components/resume-components/ComponentCard'
import { ComponentDetailsDialog } from '@/components/resume-components/ComponentDetailsDialog'
import { ComponentEditorDialog } from '@/components/resume-components/ComponentEditorDialog'
import { ComponentTypeTabs } from '@/components/resume-components/ComponentTypeTabs'
import {
  componentMatchesSearch,
  componentMeta,
  isComponentType,
  type ResumeComponent,
  type ResumeComponentContent,
  type ResumeComponentType
} from '@/lib/resumeComponents'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SearchField } from '@/components/ui/search-field'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

const EMPTY_COMPONENTS: ResumeComponent[] = []

const DEFAULT_TYPE: ResumeComponentType = 'work'

const heading = (
  <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight text-white sm:text-2xl">
    Components
  </h1>
)

export default function ComponentsPage() {
  return (
    <Suspense
      fallback={
        <>
          {/* As tall as the real header, search and tabs. */}
          <div className="h-[11.5rem] pt-[3px] sm:h-[10.0625rem]">
            {heading}
          </div>
          <CardSkeletons label="Loading components" count={6} />
        </>
      }
    >
      <ComponentsContent />
    </Suspense>
  )
}

function ComponentsContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const urlType = searchParams.get('type')
  const activeType = isComponentType(urlType) ? urlType : DEFAULT_TYPE
  const client = useQueryClient()
  const account = useQueryAccount()
  const request = useQuery(componentsQuery(account))
  const components = request.data ?? EMPTY_COMPONENTS
  const loading = request.isPending
  const error =
    request.isError && !request.data ? 'Unable to load components.' : null
  const [query, setQuery] = useState('')
  // On a first load the cards replace the skeletons, so they only fade.
  const [slideIn, setSlideIn] = useState(!!request.data)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<ResumeComponent | null>(null)
  const [details, setDetails] = useState<ResumeComponent | null>(null)
  const [deleting, setDeleting] = useState<ResumeComponent | null>(null)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    if (searchParams.get('type') === activeType) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('type', activeType)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [activeType, pathname, router, searchParams])

  async function refreshComponents() {
    await client.cancelQueries({ queryKey: queryKeys.components(account) })
    await client.invalidateQueries({ queryKey: queryKeys.components(account) })
  }

  const activeComponents = components
    .filter((component) => component.type === activeType)
    .filter((component) => componentMatchesSearch(component, query))

  const hasAnyComponents = components.length > 0

  function changeType(type: ResumeComponentType) {
    setSlideIn(true)
    const params = new URLSearchParams(searchParams.toString())
    params.set('type', type)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  async function saveComponent(content: ResumeComponentContent) {
    const res = await fetch(
      editing ? `/api/components/${editing._id}` : '/api/components',
      {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: editing?.type ?? activeType, content })
      }
    )
    const data = res.status === 204 ? null : await res.json().catch(() => null)

    if (res.status === 409) {
      throw new Error('That component is already saved.')
    }

    if (!res.ok) {
      throw new Error(data?.error ?? 'Unable to save component.')
    }

    await refreshComponents()
    toast.success(editing ? 'Component updated.' : 'Component created.')
    setEditing(null)
  }

  async function confirmDelete() {
    if (!deleting) return
    setRemoving(true)
    await deleteComponent(deleting)
    setRemoving(false)
  }

  async function deleteComponent({ _id }: ResumeComponent) {
    const res = await fetch(`/api/components/${_id}`, {
      method: 'DELETE'
    }).catch(() => null)
    if (!res?.ok) {
      toast.error('Unable to delete component.')
      return
    }
    const queryKey = queryKeys.components(account)
    const state = client.getQueryState(queryKey)
    await client.cancelQueries({ queryKey })
    client.setQueryData<ResumeComponent[]>(queryKey, (items) =>
      items?.filter((item) => item._id !== _id)
    )
    // The cancelled refresh may have been fetching a confirmed save.
    if (state && (state.fetchStatus !== 'idle' || state.isInvalidated)) {
      await client.invalidateQueries({ queryKey })
    }
    setDetails((current) => (current?._id === _id ? null : current))
    setDeleting(null)
    toast.success('Component deleted.')
  }

  return (
    <>
      <div>
        <div className="mb-[18px] flex items-center justify-between gap-2.5">
          {heading}
          <Button
            type="button"
            aria-label={componentMeta[activeType].newLabel}
            onClick={() => {
              setEditing(null)
              setEditorOpen(true)
            }}
          >
            <PlusIcon />
            New
          </Button>
        </div>

        <SearchField
          placeholder="Search components"
          value={query}
          onChange={setQuery}
        />
        <ComponentTypeTabs
          components={request.data}
          active={activeType}
          onChange={changeType}
          className="mb-[19px] mt-[13px]"
        />

        {request.isError && request.data && (
          <p role="status" className="mb-4 text-sm text-slate-400">
            Unable to refresh components.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void request.refetch()}
            >
              Retry
            </button>
          </p>
        )}
        {loading && <CardSkeletons label="Loading components" count={6} />}

        {error && (
          <div
            role="alert"
            className="rounded-app-card bg-red-500/10 px-5 py-4 text-sm text-red-400"
          >
            {error}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void request.refetch()}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && !hasAnyComponents && (
          <div className="flex flex-col items-center justify-center rounded-app-card bg-app-surfaceElevated px-4 py-24 text-center">
            <p className="mb-4 text-slate-400">
              You haven&apos;t saved any reusable components yet.
            </p>
            <Button
              type="button"
              onClick={() => setEditorOpen(true)}
              variant="secondary"
            >
              <PlusIcon />
              {componentMeta[activeType].newLabel}
            </Button>
          </div>
        )}

        {!loading &&
          !error &&
          hasAnyComponents &&
          activeComponents.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-app-card bg-app-surfaceElevated px-4 py-24 text-center">
              <p className="mb-4 text-slate-400">
                No {componentMeta[activeType].pluralLabel.toLowerCase()}{' '}
                {query.trim() ? 'match your search.' : 'saved yet.'}
              </p>
              {query.trim() ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setQuery('')}
                >
                  Clear search
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditorOpen(true)}
                >
                  <PlusIcon />
                  {componentMeta[activeType].newLabel}
                </Button>
              )}
            </div>
          )}

        {!loading && !error && activeComponents.length > 0 && (
          <div
            key={activeType}
            className={cn(
              'grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4',
              slideIn ? 'stagger-children' : 'duration-300 animate-in fade-in-0'
            )}
          >
            {activeComponents.map((component) => (
              <ComponentCard
                key={component._id}
                component={component}
                mode="library"
                onOpen={setDetails}
                onEdit={(item) => {
                  setEditing(item)
                  setEditorOpen(true)
                }}
                onDelete={setDeleting}
              />
            ))}
          </div>
        )}
      </div>

      <ComponentEditorDialog
        open={editorOpen}
        type={editing?.type ?? activeType}
        component={editing}
        onOpenChange={(open) => {
          setEditorOpen(open)
          if (!open) setEditing(null)
        }}
        onSave={saveComponent}
      />

      <ComponentDetailsDialog
        component={details}
        mode="library"
        onOpenChange={(open) => !open && setDetails(null)}
        onEdit={(item) => {
          setDetails(null)
          setEditing(item)
          setEditorOpen(true)
        }}
        onDelete={(item) => setDeleting(item)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this component?"
        description="Resumes that already use it won't change."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        busy={removing}
      />
    </>
  )
}
