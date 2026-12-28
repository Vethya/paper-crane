import { useSyncExternalStore } from 'react'

// The resume a visitor without an account is working on. The generator saves
// it in this browser under the same key.
const DRAFT_KEY = 'jsonResume'

export function hasDraft() {
  return !!localStorage.getItem(DRAFT_KEY)
}

export function deleteDraft() {
  localStorage.removeItem(DRAFT_KEY)
}

// Throws when the text is not a resume, and then leaves the draft alone.
export async function importDraft(json: string) {
  // Loaded only now, because most visitors never import a file.
  const { resumeImportSchema } = await import('./resumeImportSchema')
  const resume = resumeImportSchema.parse(JSON.parse(json))
  localStorage.setItem(DRAFT_KEY, JSON.stringify(resume))
}

// Other tabs can start or delete a draft while this page is open.
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify)
  return () => window.removeEventListener('storage', notify)
}

export function useHasDraft() {
  return useSyncExternalStore(subscribe, hasDraft, () => false)
}
