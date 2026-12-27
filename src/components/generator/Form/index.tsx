'use client'

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { isCancelledError, useQueryClient } from '@tanstack/react-query'
import { useQueryAccount } from '@/components/providers/QueryProvider'
import { authClient } from '@/db/auth-client'
import { loadResume } from '@/lib/resumeCache'
import { boundSaver } from '@/lib/externalChanges'
import { setResumeBaseVersion } from '@/lib/resumeVersion'
import { useExternalChanges } from '@/hooks/useExternalChanges'
import { FormProvider, useForm } from 'react-hook-form'
import { useAtom, useAtomValue, useSetAtom, useStore } from 'jotai'
import { FormSkeleton } from '@/components/ui/skeleton'
import { TemplatesSection } from './sections/TemplatesSection'
import { ProfileSection } from './sections/ProfileSection'
import { EducationSection } from './sections/EducationSection'
import { WorkSection } from './sections/WorkSection'
import { SkillsSection } from './sections/SkillsSection'
import { AwardSection } from './sections/AwardsSection'
import { ProjectsSection } from './sections/projectsSection'
import {
  resumeAtom,
  resumePhotoAtom,
  isLoadingResumeAtom,
  markBuiltAtom,
  resumeTitleAtom,
  loadedResumeIdAtom,
  resumeLoadErrorAtom
} from '../../../atoms/resume'
import { formDataAtom, formSetValueAtom } from '../../../atoms/formData'
import { AgentFieldFocuser } from '../../agent/AgentFieldFocuser'
import { agentPendingEditsAtom } from '../../../atoms/agentEdits'
import { resumeTagsAtom } from '../../../atoms/resumeTags'
import { FormValues } from '../../../types'
import {
  browserStorage,
  clearDraft,
  findRecovery,
  readDraft,
  type Recovery
} from '../../../lib/draftRecovery'
import { Button } from '@/components/ui/button'
import { RecoveryBanner } from '../RecoveryBanner'
import { twMerge } from 'tailwind-merge'

import latex, { prewarm } from '../../../lib/latex'
import getTemplateData from '../../../lib/templates'
import { templateEngine } from '../../../lib/templates/engines'
import { supportsPhoto } from '../../../lib/templates/photo'
import { prepareResumeBuild } from '../../../lib/resumeBuild'
import {
  forgetPhoto,
  loadPhoto,
  resumePhotoUrl
} from '../../../lib/resumePhoto'
import { toast } from '../../ui/sonner'
import { createRenderScheduler } from '../../../lib/renderScheduler'

const initialFormValues: FormValues = {
  headings: {},
  sections: ['profile', 'education', 'work', 'skills', 'projects', 'awards'],
  selectedTemplate: 1
}

function hasContent(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0
  return (
    !!value &&
    typeof value === 'object' &&
    Object.values(value).some(hasContent)
  )
}

interface FormProps {
  className?: string
  activeSection?: string
  formId?: string
  controlsExternalUpdates?: boolean
}

export function Form({
  className,
  activeSection = 'basics',
  formId = 'resume-form',
  controlsExternalUpdates = true
}: FormProps) {
  const searchParams = useSearchParams()
  const currSection = activeSection
  const resumeId = searchParams.get('id')
  const client = useQueryClient()
  const account = useQueryAccount()
  const { isPending: sessionPending } = authClient.useSession()
  const [loadError, setLoadError] = useAtom(resumeLoadErrorAtom)
  const [loadAttempt, setLoadAttempt] = useState(0)

  const store = useStore()
  const [, setResume] = useAtom(resumeAtom)
  const [, setFormData] = useAtom(formDataAtom)
  const [, setResumeTags] = useAtom(resumeTagsAtom)
  const [isLoadingResume, setIsLoadingResume] = useAtom(isLoadingResumeAtom)
  const setFormSetValue = useSetAtom(formSetValueAtom)
  const markBuilt = useSetAtom(markBuiltAtom)
  const setResumeTitle = useSetAtom(resumeTitleAtom)
  const [loadedResumeId, setLoadedResumeId] = useAtom(loadedResumeIdAtom)
  const pendingEdits = useAtomValue(agentPendingEditsAtom)
  const setPendingEdits = useSetAtom(agentPendingEditsAtom)
  const [photo, setPhoto] = useAtom(resumePhotoAtom)
  const formContext = useForm<FormValues>({ defaultValues: initialFormValues })
  const [recovery, setRecovery] = useState<Recovery | null>(null)
  // Remounts inputs on reload: reset() keeps what an input shows for a missing key.
  const [formKey, setFormKey] = useState(0)
  const scheduler = useMemo(() => createRenderScheduler({ compile: latex }), [])
  const owner = useMemo(
    () => ({
      resumeId,
      active: true,
      ready: !resumeId,
      renders: 0,
      // The render that is loading its photo. A newer one takes its place.
      waiting: null as { force: boolean } | null,
      // The photo that failed, the message about it, and when to try again.
      // Until then, builds go on without it at once.
      missingPhoto: null as {
        url: string
        message: string | number
        retryAt: number
      } | null
    }),
    [resumeId]
  )

  useEffect(() => {
    owner.active = true
    return () => {
      owner.active = false
      scheduler.invalidate()
      setResume((current) => ({ ...current, isLoading: false }))
    }
  }, [owner, scheduler, setResume])

  useEffect(() => {
    // A resume still loading reads as the default template, so pdfLaTeX.
    const warm = () =>
      void prewarm(templateEngine(formContext.getValues('selectedTemplate')))
    if (typeof window.requestIdleCallback === 'function') {
      const task = window.requestIdleCallback(warm)
      return () => window.cancelIdleCallback(task)
    }
    const task = setTimeout(warm, 0)
    return () => clearTimeout(task)
  }, [formContext])

  const clearMissingPhoto = useCallback(() => {
    if (owner.missingPhoto) toast.dismiss(owner.missingPhoto.message)
    owner.missingPhoto = null
  }, [owner])

  // The message goes away with its photo or resume.
  useEffect(() => clearMissingPhoto, [clearMissingPhoto, photo])

  const reportMissingPhoto = useCallback(
    (url: string) => {
      // Removed or replaced while it was loading, so nothing is missing.
      if (store.get(resumePhotoAtom) !== url) return
      if (owner.missingPhoto?.url !== url) {
        const message = toast.error(
          'Unable to load your photo, so the PDF does not show it.',
          {
            // Until the photo loads, so there is always a way to retry.
            duration: Infinity,
            closeButton: true,
            action: {
              label: 'Retry',
              // Submitting the form is the manual rebuild.
              onClick: () => {
                if (!owner.active) return
                const form = document.getElementById(formId)
                ;(form as HTMLFormElement | null)?.requestSubmit()
              }
            }
          }
        )
        owner.missingPhoto = { url, message, retryAt: 0 }
      }
      owner.missingPhoto.retryAt = Date.now() + 30_000
    },
    [owner, store, formId]
  )

  const generateAndSetResume = useCallback(
    async (
      formValues: FormValues,
      shouldCommit: () => boolean = () => true,
      force = false
    ) => {
      const buildPayload = prepareResumeBuild(formValues)
      setResume((current) => ({ ...current, isError: false, isLoading: true }))
      const photoUrl = supportsPhoto(buildPayload.selectedTemplate)
        ? store.get(resumePhotoAtom)
        : null
      if (force || !photoUrl) clearMissingPhoto()
      // Loaded before the build is queued, so a slow photo holds up no other.
      // A manual rebuild stays one when an edit takes its place.
      const turn = { force: force || !!owner.waiting?.force }
      owner.waiting = turn
      const missing = owner.missingPhoto
      let photo: string | null = null
      if (
        photoUrl &&
        !(missing?.url === photoUrl && Date.now() < missing.retryAt)
      ) {
        photo = await loadPhoto(photoUrl).catch(() => null)
        if (!owner.active || owner.waiting !== turn) return
        if (photo) clearMissingPhoto()
        else reportMissingPhoto(photoUrl)
      }
      owner.waiting = null
      owner.renders++
      try {
        const result = await scheduler.request(
          { ...getTemplateData(buildPayload, photo), owner },
          turn
        )
        if (result.status === 'skipped') {
          if (result.built && owner.active && shouldCommit())
            markBuilt(buildPayload)
          return
        }
        if (result.status !== 'done') return
        if (!owner.active || !shouldCommit()) {
          URL.revokeObjectURL(result.url)
          return
        }
        markBuilt(buildPayload)
        setResume({ url: result.url, isError: false, isLoading: false })
      } catch (error) {
        if (!owner.active || owner.waiting || !shouldCommit()) return
        console.error(error)
        setResume((current) => ({
          ...current,
          isError: true,
          isLoading: false
        }))
      } finally {
        owner.renders--
        if (owner.active)
          setResume((current) => ({
            ...current,
            isLoading: owner.renders > 0 || !!owner.waiting
          }))
      }
    },
    [
      setResume,
      markBuilt,
      scheduler,
      owner,
      store,
      clearMissingPhoto,
      reportMissingPhoto
    ]
  )

  useEffect(() => {
    let cancelled = false
    let loaded: FormValues | undefined
    const renderLoaded = () => {
      if (cancelled || document.hidden || !loaded) return
      void generateAndSetResume(loaded, () => !cancelled)
      loaded = undefined
    }
    document.addEventListener('visibilitychange', renderLoaded)

    async function loadData() {
      setRecovery(null)
      setLoadError(null)
      setPhoto(null)
      forgetPhoto()
      if (resumeId) {
        setIsLoadingResume(true)
        if (sessionPending) return
        try {
          if (!account) return setLoadError('Sign in to open this resume.')
          const data = await loadResume(
            client,
            account,
            resumeId,
            !!readDraft(browserStorage, resumeId)
          )
          if (cancelled) return
          const content = data.content as FormValues
          // Offer back edits the server never confirmed, else drop the backup.
          const found = findRecovery(
            readDraft(browserStorage, resumeId),
            content,
            data.updatedAt
          )
          if (found) setRecovery(found)
          else clearDraft(browserStorage, resumeId)
          formContext.reset(content)
          setFormData(content)
          setResumeBaseVersion(resumeId, data.version ?? 0)
          setLoadedResumeId(resumeId)
          setPhoto(resumePhotoUrl(resumeId, data.photoId))
          setResumeTags(data.tags ?? [])
          setResumeTitle(data.title ?? '')
          owner.ready = true
          loaded = content
          renderLoaded()
        } catch (error) {
          if (cancelled) return
          // A save or tag change cancels this read, so start it again.
          if (isCancelledError(error)) setLoadAttempt((attempt) => attempt + 1)
          else setLoadError('Unable to load resume.')
        } finally {
          if (!cancelled) setIsLoadingResume(false)
        }
      } else {
        setIsLoadingResume(false)
        const lastSession = localStorage.getItem('jsonResume')
        if (lastSession) {
          const jsonResume = JSON.parse(lastSession) as FormValues
          formContext.reset(jsonResume)
          setFormData(jsonResume)
        } else {
          formContext.reset(initialFormValues)
          setFormData(initialFormValues)
        }
      }
    }

    loadData()

    const subscription = formContext.watch((data) => {
      if (!resumeId) {
        localStorage.setItem('jsonResume', JSON.stringify(data))
      }
      setFormData(data as FormValues)
    })

    return () => {
      cancelled = true
      setLoadedResumeId(null)
      setLoadError(null)
      subscription.unsubscribe()
      document.removeEventListener('visibilitychange', renderLoaded)
    }
  }, [
    resumeId,
    formContext,
    setFormData,
    setLoadedResumeId,
    setPhoto,
    setResumeTags,
    setResumeTitle,
    setIsLoadingResume,
    generateAndSetResume,
    owner,
    client,
    account,
    sessionPending,
    loadAttempt,
    setLoadError
  ])

  useEffect(() => {
    let cancelled = false
    let revision = 0
    let timer: ReturnType<typeof setTimeout>
    const enabled = () =>
      !cancelled && owner.ready && !document.hidden && !isLoadingResume
    const changed = () => {
      const version = ++revision
      clearTimeout(timer)
      if (!enabled()) return
      timer = setTimeout(async () => {
        if (!enabled()) return
        const valid = await formContext.trigger()
        if (!valid || !enabled() || version !== revision) return
        const payload = prepareResumeBuild(
          formContext.getValues(),
          pendingEdits
        )
        if (
          !resumeId &&
          !store.get(resumeAtom).url &&
          ![
            payload.basics,
            payload.work,
            payload.education,
            payload.skills,
            payload.projects,
            payload.awards
          ].some(hasContent)
        )
          return
        await generateAndSetResume(payload)
      }, 700)
    }
    const subscription = formContext.watch(changed)
    document.addEventListener('visibilitychange', changed)
    changed()
    return () => {
      cancelled = true
      clearTimeout(timer)
      subscription.unsubscribe()
      document.removeEventListener('visibilitychange', changed)
    }
  }, [
    formContext,
    pendingEdits,
    photo,
    isLoadingResume,
    generateAndSetResume,
    resumeId,
    owner,
    store
  ])

  // Register setValue so the agent edit system can apply / restore values from outside the form
  useEffect(() => {
    if (!controlsExternalUpdates) return
    setFormSetValue(() => formContext.setValue)
    return () => setFormSetValue(null)
  }, [controlsExternalUpdates, setFormSetValue, formContext.setValue])

  const external = useExternalChanges({
    resumeId,
    account,
    ready: !!resumeId && loadedResumeId === resumeId && !isLoadingResume,
    recovering: !!recovery,
    applyServer: ({ content, ...data }, discardLocal) => {
      if (!resumeId) return
      if (discardLocal) {
        clearDraft(browserStorage, resumeId)
        setPendingEdits([])
      }
      // Autosave treats the server copy as saved, so it never sends it back
      // and never sends the edits being discarded.
      boundSaver(resumeId)?.adopt(JSON.stringify(content))
      const found = findRecovery(
        readDraft(browserStorage, resumeId),
        content,
        data.updatedAt
      )
      if (!found) clearDraft(browserStorage, resumeId)
      setRecovery(found)
      formContext.reset(content)
      setFormKey((key) => key + 1)
      setFormData(content)
      setResumeBaseVersion(resumeId, data.version ?? 0)
      setPhoto(resumePhotoUrl(resumeId, data.photoId))
      setResumeTags(data.tags ?? [])
      setResumeTitle(data.title ?? '')
      if (!document.hidden) void generateAndSetResume(content)
    }
  })

  const handleFormSubmit = useCallback(async () => {
    if (!owner.ready) return

    const formValues = prepareResumeBuild(formContext.getValues(), pendingEdits)

    await generateAndSetResume(formValues, undefined, true)
  }, [formContext, generateAndSetResume, pendingEdits, owner])

  // Restoring changes the form, so autosave saves the restored content.
  function restoreDraft() {
    if (!recovery) return
    const content = JSON.parse(recovery.content) as FormValues
    formContext.reset(content)
    setFormData(content)
    setRecovery(null)
  }

  function discardDraft() {
    if (resumeId) clearDraft(browserStorage, resumeId)
    setRecovery(null)
  }

  return (
    <FormProvider {...formContext}>
      <form
        className={twMerge(
          'overflow-x-hidden overflow-y-auto xl:h-full',
          external.changedElsewhere && 'scroll-pt-48',
          className
        )}
        data-resume-form
        id={formId}
        method="post"
        onSubmit={formContext.handleSubmit(handleFormSubmit)}
      >
        {loadError ? (
          <div role="alert" className="p-6 text-sm text-red-400">
            {loadError}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              Retry
            </button>
          </div>
        ) : resumeId && (isLoadingResume || loadedResumeId !== resumeId) ? (
          <FormSkeleton />
        ) : (
          <>
            {/* Always here, so screen readers announce the card in it. */}
            <div
              role="status"
              className="sticky top-0 z-20 rounded-t-app-panel bg-app-surface px-6 pt-6 empty:pt-0"
            >
              {external.changedElsewhere && (
                <div className="review-accent-border rounded-app-card border bg-app-background p-4 text-sm">
                  <p className="review-accent-text font-medium">
                    This resume was changed somewhere else (for example by
                    Claude).
                  </p>
                  <p className="mt-1 text-slate-400">
                    {external.reviewing
                      ? 'Load latest discards your unsaved edits and the agent review. To keep yours, finish the review first.'
                      : 'Your edits are not saved until you choose. Load latest discards them. Keep mine replaces the other change.'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={external.loading}
                      onClick={() => void external.loadLatest()}
                    >
                      Load latest
                    </Button>
                    {!external.reviewing && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={external.loading}
                        onClick={() => void external.keepMine()}
                      >
                        Keep mine
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <Fragment key={formKey}>
              {recovery && (
                <RecoveryBanner
                  recovery={recovery}
                  onRestore={restoreDraft}
                  onDiscard={discardDraft}
                />
              )}
              <AgentFieldFocuser />
              {/* The key remounts it, so each section fades in on switch. */}
              <div key={currSection} className="motion-safe:animate-enter-up">
                {currSection === 'templates' && <TemplatesSection />}
                {currSection === 'basics' && <ProfileSection />}
                {currSection === 'education' && <EducationSection />}
                {currSection === 'work' && <WorkSection />}
                {currSection === 'skills' && <SkillsSection />}
                {currSection === 'awards' && <AwardSection />}
                {currSection === 'projects' && <ProjectsSection />}
              </div>
            </Fragment>
          </>
        )}
      </form>
    </FormProvider>
  )
}
