// The version of the content this page loaded, or last saved.
// It lives here rather than in the query cache. A refetch can store a newer
// server version while the form still shows the content it loaded.
const baseVersions = new Map<string, number>()

export function resumeBaseVersion(id: string) {
  return baseVersions.get(id) ?? 0
}

export function setResumeBaseVersion(id: string, version: number) {
  baseVersions.set(id, version)
}

// An accepted content save wrote the form, so its response version belongs to
// that form. A late acknowledgement never moves the version backwards.
export function noteAcceptedVersion(id: string, version: number) {
  if (!Number.isSafeInteger(version) || version < 0) return
  const current = baseVersions.get(id)
  if (current === undefined || version > current) baseVersions.set(id, version)
}

// Content saves of this page that have not answered yet. Normally only one
// runs at a time, but closing the tab sends the last edit while the previous
// save may still be in flight. That earlier save will bump the version by
// one, so the last edit names the version after it instead of conflicting
// with its own predecessor. If the earlier save fails, the last edit gets a
// 409 and stays in the local draft, as any conflict does.
const inFlight = new Map<string, number>()

export function startContentSave(id: string) {
  const running = inFlight.get(id) ?? 0
  inFlight.set(id, running + 1)
  return resumeBaseVersion(id) + running
}

export function finishContentSave(id: string) {
  const running = (inFlight.get(id) ?? 1) - 1
  if (running > 0) inFlight.set(id, running)
  else inFlight.delete(id)
}
