'use client'

import { useEffect, useRef, useState } from 'react'
import { useAtomValue } from 'jotai'
import { isCancelledError, useQueryClient } from '@tanstack/react-query'
import { agentPendingEditsAtom } from '@/atoms/agentEdits'
import { formDataAtom } from '@/atoms/formData'
import { toast } from '@/components/ui/sonner'
import {
  boundSaver,
  externalChangeAction,
  hasLocalWork,
  subscribeSaveConflicts
} from '@/lib/externalChanges'
import { loadResume } from '@/lib/resumeCache'
import { resumeBaseVersion, setResumeBaseVersion } from '@/lib/resumeVersion'
import type { SavedResume } from '@/lib/queries'

// Notices changes made somewhere else, for example by Claude: reloads the form
// when nothing local would be lost, and otherwise asks the user.
export function useExternalChanges({
  resumeId,
  account,
  ready,
  applyServer
}: {
  resumeId: string | null
  account: string | null
  ready: boolean
  applyServer: (data: SavedResume, discardLocal: boolean) => void
}) {
  const client = useQueryClient()
  const formData = useAtomValue(formDataAtom)
  const reviewing = useAtomValue(agentPendingEditsAtom).some(
    (edit) => edit.status === 'pending'
  )
  const [conflictVersion, setConflictVersion] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const live = useRef({
    reviewing,
    generation: 0,
    checking: false,
    formData,
    applyServer
  }).current
  live.reviewing = reviewing
  live.formData = formData
  live.applyServer = applyServer

  useEffect(() => {
    if (!resumeId || !account || !ready) return
    // While autosave has edits pending or in flight, skip checks: our own save
    // moves the version, and a real conflict comes back as a 409 instead.
    const saverBusy = () => !!boundSaver(resumeId)?.hasUnsavedChanges()
    const stop = subscribeSaveConflicts((id, version) => {
      if (id === resumeId && version > resumeBaseVersion(id))
        setConflictVersion(version)
    })
    const check = async () => {
      if (document.hidden || live.checking || saverBusy()) return
      live.checking = true
      const generation = live.generation
      try {
        const response = await fetch(
          `/api/resumes/${resumeId}?fields=version`,
          { cache: 'no-store' }
        )
        // Signed out or deleted: stop asking until the editor opens again.
        if (response.status === 401 || response.status === 404)
          return clearInterval(timer)
        const { version } = response.ok ? await response.json() : {}
        if (generation !== live.generation || saverBusy()) return
        if (typeof version !== 'number') return
        const action = externalChangeAction(
          version,
          resumeBaseVersion(resumeId),
          hasLocalWork(live.reviewing)
        )
        if (action !== 'reload')
          return setConflictVersion(action === 'banner' ? version : null)
        const data = await loadResume(client, account, resumeId, true)
        if (generation !== live.generation || saverBusy()) return
        if (hasLocalWork(live.reviewing)) return setConflictVersion(version)
        live.applyServer(data, false)
        setConflictVersion(null)
        toast('Updated with changes made in another place.')
      } catch {
        // The next check tries again.
      } finally {
        live.checking = false
      }
    }
    const onShow = () => void (document.hidden || check())
    document.addEventListener('visibilitychange', onShow)
    const timer = setInterval(() => void check(), 10_000)
    return () => {
      live.generation += 1
      stop()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onShow)
      setConflictVersion(null)
    }
  }, [account, client, live, ready, resumeId])

  return {
    changedElsewhere: conflictVersion !== null,
    loading,
    reviewing,
    loadLatest: async () => {
      if (!resumeId || !account) return
      const generation = ++live.generation
      // Drop the debounced save of the edits being discarded.
      boundSaver(resumeId)?.cancel()
      setLoading(true)
      try {
        // A save that finishes meanwhile cancels the read, so try again.
        for (let attempt = 1; ; attempt++) {
          try {
            const data = await loadResume(client, account, resumeId, true)
            if (generation !== live.generation) return
            live.applyServer(data, true)
            return setConflictVersion(null)
          } catch (error) {
            if (!isCancelledError(error) || attempt === 3) throw error
          }
        }
      } catch {
        toast('Could not load the latest version. Try again.')
      } finally {
        setLoading(false)
      }
    },
    // Hidden during an agent review: saving now would save unreviewed edits.
    keepMine: async () => {
      const saver = resumeId ? boundSaver(resumeId) : null
      if (!saver || !resumeId || conflictVersion === null || !live.formData)
        return
      live.generation += 1
      setResumeBaseVersion(resumeId, conflictVersion)
      setConflictVersion(null)
      saver.overwrite(JSON.stringify(live.formData))
      await saver.flush()
    }
  }
}
