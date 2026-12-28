'use client'

import { useCallback, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { tagsQuery, type TagItem } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useSearchParams } from 'next/navigation'
import { useAtom, useAtomValue } from 'jotai'
import { PlusIcon, TagIcon } from '@/components/ui/icons'
import { loadedResumeIdAtom } from '@/atoms/resume'
import { resumeTagsAtom } from '@/atoms/resumeTags'
import { TagEditor } from './TagEditor'
import { TagOption } from './TagOption'
import { tagColorMap } from '@/lib/tagColors'
import { useOnClickOutside } from '@/hooks/useOnClickOutside'
import { usePatchResume, useResumeSaver } from '@/hooks/useResumeSaver'

const MAX_DOTS = 5
const COLUMNS = 4

export function TagPicker() {
  const patchResume = usePatchResume()
  const saveTags = useCallback(
    async (id: string, snapshot: string) => {
      await patchResume(id, `{"tags":${snapshot}}`)
    },
    [patchResume]
  )
  const searchParams = useSearchParams()
  const resumeId = searchParams.get('id')
  // Another resume may open while a tag is saving.
  const openResume = useRef(resumeId)
  openResume.current = resumeId

  const [resumeTags, setResumeTags] = useAtom(resumeTagsAtom)
  // Until the resume loads, resumeTags is empty or holds the tags of the resume
  // opened before it. A save would replace the real tags with that list.
  const loaded = useAtomValue(loadedResumeIdAtom) === resumeId
  const account = useQueryAccount()
  const tagRequest = useQuery(tagsQuery(account))
  const allTags = tagRequest.data ?? []
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  // null shows the list of tags.
  const [editor, setEditor] = useState<{
    tag?: TagItem
    name?: string
  } | null>(null)
  const [locked, setLocked] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)
  // Where to go once the user agrees to discard.
  const destination = useRef<'list' | 'closed'>('closed')
  const discarded = useRef(false)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [activeTagId, setActiveTagId] = useState<string | null>(null)
  const dropdownId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const go = useCallback((to: 'list' | 'closed') => {
    if (to === 'list') setEditor(null)
    else setOpen(false)
  }, [])
  // Every way out of the popup, except saving or deleting a tag.
  const leave = useCallback(
    (to: 'list' | 'closed') => {
      if (locked || discardOpen) return
      if (!dirty) return go(to)
      destination.current = to
      setDiscardOpen(true)
    },
    [locked, discardOpen, dirty, go]
  )
  const closeHandler = useCallback(() => leave('closed'), [leave])
  useOnClickOutside(containerRef, closeHandler)

  const saverRef = useResumeSaver('tags', resumeId, saveTags, '')

  // Renaming or deleting a tag also changes the saved list on the server, so
  // the saver cannot tell which list is already saved. Always send the latest.
  function scheduleSaveTags(tags: string[]) {
    saverRef.current?.overwrite(JSON.stringify(tags))
  }

  const filtered = allTags.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  )
  const exactMatch = allTags.some(
    (t) => t.name.toLowerCase() === search.trim().toLowerCase()
  )
  const showCreate = tagRequest.isSuccess && search.trim() !== '' && !exactMatch

  const activeIndex = Math.max(
    0,
    filtered.findIndex((tag) => tag._id === activeTagId)
  )

  function focusTag(index: number) {
    if (!filtered[index]) return
    setActiveTagId(filtered[index]._id)
    optionRefs.current[index]?.focus()
  }

  function toggleTag(tagName: string) {
    if (!loaded) return
    const newTags = resumeTags.includes(tagName)
      ? resumeTags.filter((t) => t !== tagName)
      : [...resumeTags, tagName]
    setResumeTags(newTags)
    scheduleSaveTags(newTags)
  }

  function handleTagCreated(tag: TagItem) {
    // Auto-attach the newly created tag
    if (resumeId && openResume.current === resumeId) {
      const newTags = [...resumeTags, tag.name]
      setResumeTags(newTags)
      scheduleSaveTags(newTags)
    }
    setSearch('')
  }

  // An earlier save may still hold the old name, so send the new list after it.
  function replaceTag(tagId: string, name?: string) {
    const old = allTags.find((t) => t._id === tagId)?.name
    if (!old || old === name) return
    const replace = (names: string[]) =>
      names.flatMap((n) => (n === old ? (name ?? []) : n))
    setResumeTags(replace)
    if (openResume.current === resumeId && resumeTags.includes(old))
      scheduleSaveTags(replace(resumeTags))
  }

  function handleEscape(event: KeyboardEvent<HTMLElement>) {
    // Keys pressed in the delete dialog bubble here through React.
    const inside = event.currentTarget.contains(event.target as Node)
    if (event.key === 'Escape' && inside && !locked) {
      event.preventDefault()
      event.stopPropagation()
      leave('closed')
      if (!dirty) triggerRef.current?.focus()
    }
  }

  const attachedTags = loaded
    ? allTags.filter((t) => resumeTags.includes(t.name))
    : []

  return (
    // On phones the popup is as wide as the header, so it hangs from that.
    <div ref={containerRef} className="sm:relative">
      <button
        disabled={!account || !loaded}
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dropdownId : undefined}
        aria-label={
          attachedTags.length
            ? `Tags: ${attachedTags.map((tag) => tag.name).join(', ')}`
            : 'Tags'
        }
        onClick={() => {
          if (open) return leave('closed')
          setOpen(true)
          setEditor(null)
          setSearch('')
          setActiveTagId(null)
        }}
        className="flex h-10 items-center gap-[7px] rounded-full px-2.5 text-slate-400 transition-colors duration-200 hover:bg-app-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 aria-expanded:bg-app-control sm:h-8"
      >
        {attachedTags.length === 0 && <TagIcon size={17} />}
        {attachedTags.slice(0, MAX_DOTS).map((tag) => (
          <span
            key={tag._id}
            className="size-2.5 shrink-0 rounded-full duration-200 ease-smooth animate-in zoom-in-0 motion-reduce:animate-none"
            style={{ backgroundColor: tagColorMap[tag.color].hex }}
          />
        ))}
        {attachedTags.length > MAX_DOTS && (
          <span className="text-xs font-semibold">
            +{attachedTags.length - MAX_DOTS}
          </span>
        )}
      </button>

      {open && (
        <div
          id={dropdownId}
          role="dialog"
          aria-label="Resume tags"
          // Safari does not focus clicked buttons. This keeps Escape working.
          tabIndex={-1}
          onKeyDown={handleEscape}
          className="outline-none absolute right-2.5 top-[3.375rem] z-50 w-[calc(100%-1.25rem)] max-w-[22.375rem] origin-top-right rounded-app-panel bg-popover p-[13px] shadow-app-pop duration-200 ease-smooth animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none sm:right-0 sm:top-[2.375rem] sm:w-[17.8125rem]"
        >
          {editor ? (
            <TagEditor
              tag={editor.tag}
              initialName={editor.name}
              onBack={() => go('list')}
              onCancel={() => leave('list')}
              onLockChange={setLocked}
              onDirtyChange={setDirty}
              onCreated={handleTagCreated}
              onUpdated={(tag) => replaceTag(tag._id, tag.name)}
              onDeleted={(tagId) => replaceTag(tagId)}
            />
          ) : (
            <>
              <Input
                autoFocus
                value={search}
                aria-label="Search or create"
                placeholder="Search or create"
                onChange={(e) => {
                  setSearch(e.target.value)
                  setActiveTagId(null)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' && filtered.length) {
                    event.preventDefault()
                    focusTag(0)
                  }
                }}
              />

              {tagRequest.isError && (
                <p role="alert" className="pt-2.5 text-xs text-red-400">
                  Unable to refresh tags.{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => void tagRequest.refetch()}
                  >
                    Retry
                  </button>
                </p>
              )}

              <div className="-mr-[5px] my-2.5 grid max-h-[12.875rem] grid-cols-4 gap-x-0.5 gap-y-[5px] overflow-y-auto py-[3px] pr-[5px] [scrollbar-width:thin] sm:max-h-[11.375rem]">
                {tagRequest.isPending && (
                  <div
                    role="status"
                    aria-label="Loading tags"
                    aria-busy="true"
                    className="contents"
                  >
                    {[0, 1, 2, 3].map((index) => (
                      <Skeleton
                        key={index}
                        className="mx-auto my-[7px] size-[2.3125rem] rounded-full"
                      />
                    ))}
                  </div>
                )}
                {filtered.map((tag, index) => (
                  <TagOption
                    key={tag._id}
                    tag={tag}
                    attached={resumeTags.includes(tag.name)}
                    tabIndex={index === activeIndex ? 0 : -1}
                    buttonRef={(node) => {
                      optionRefs.current[index] = node
                    }}
                    onFocus={() => setActiveTagId(tag._id)}
                    onToggle={() => toggleTag(tag.name)}
                    onEdit={() => setEditor({ tag })}
                    onKeyDown={(event) => {
                      const target = {
                        ArrowRight: index + 1,
                        ArrowLeft: index - 1,
                        ArrowDown: index + COLUMNS,
                        ArrowUp: index - COLUMNS,
                        Home: 0,
                        End: filtered.length - 1
                      }[event.key]
                      if (target === undefined) return
                      event.preventDefault()
                      focusTag(target)
                    }}
                  />
                ))}
                {tagRequest.isSuccess && filtered.length === 0 && (
                  <p className="col-span-full break-words py-[26px] text-center text-[0.8125rem] text-slate-400">
                    {showCreate
                      ? `No tag called “${search.trim()}” yet`
                      : 'No tags yet'}
                  </p>
                )}
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={() =>
                  setEditor(showCreate ? { name: search.trim() } : {})
                }
              >
                <PlusIcon weight="bold" />
                <span className="truncate">
                  {showCreate ? `Create “${search.trim()}”` : 'New tag'}
                </span>
              </Button>
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard your changes?"
        description="This tag’s new name or color will be lost."
        confirmLabel="Discard"
        onConfirm={() => {
          discarded.current = true
          setDiscardOpen(false)
        }}
        onCloseAutoFocus={(event) => {
          if (!discarded.current) return
          discarded.current = false
          event.preventDefault()
          go(destination.current)
          if (destination.current === 'closed') triggerRef.current?.focus()
        }}
      />
    </div>
  )
}
