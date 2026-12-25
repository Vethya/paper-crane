import type { AutoSaver } from './autoSaver'

// Save conflicts (409) carry the server's version. The editor listens to show
// that the resume changed somewhere else.
const conflictListeners = new Set<(id: string, version: number) => void>()

export const noteSaveConflict = (id: string, version: number) => {
  conflictListeners.forEach((listener) => listener(id, version))
}

export const subscribeSaveConflicts = (
  listener: (id: string, version: number) => void
) => {
  conflictListeners.add(listener)
  return () => conflictListeners.delete(listener)
}

// The open editor's content autosaver, so a reload can adopt server content
// and "Keep mine" can force a save. Only the content saver binds itself.
let saverBinding: { id: string; saver: AutoSaver } | null = null

export const bindSaver = (id: string, saver: AutoSaver) => {
  saverBinding = { id, saver }
  return () => {
    if (saverBinding?.saver === saver) saverBinding = null
  }
}

export const boundSaver = (id: string) =>
  saverBinding?.id === id ? saverBinding.saver : null

/** What a newer server version means for the open editor. */
export const externalChangeAction = (
  serverVersion: number,
  baseVersion: number,
  unsaved: boolean
) => (serverVersion <= baseVersion ? 'none' : unsaved ? 'banner' : 'reload')

// Work a reload would lose: an agent review, edits waiting to be restored, or
// a focused input, such as "Add highlight", whose text is not in the form yet.
export const hasLocalWork = (unfinished: boolean) =>
  unfinished || !!document.activeElement?.closest('[data-resume-form]')
