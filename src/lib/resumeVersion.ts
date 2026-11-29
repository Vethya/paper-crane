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
