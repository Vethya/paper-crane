import { QueryClient } from '@tanstack/react-query'
import type { FormValues } from '@/types'
import type { ResumePreview } from './resumePreview'
import type { TagColor } from './tagColors'
import type { ResumeComponent } from './resumeComponents'

export interface ResumeListItem {
  _id: string
  title: string
  tags?: string[]
  updatedAt: string
  // Only the list route sends it, not a single resume's route.
  preview?: ResumePreview
}

export interface SavedResume extends ResumeListItem {
  content: FormValues
  contentWriter?: { id: string; revision: number }
  // Missing on resumes saved before versions existed. Treat that as 0.
  version?: number
  photoId?: string
}

export interface TagItem {
  _id: string
  name: string
  color: TagColor
}

/** An app that the user allowed to use this account. */
export interface Consent {
  clientId: string
  scopes?: string[]
}

export class ApiError extends Error {
  constructor(public status: number) {
    super(`Request failed with status ${status}`)
  }
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: (count, error) =>
          !(error instanceof ApiError && error.status < 500) && count < 1
      }
    }
  })
}

export const queryKeys = {
  resumes: (account: string | null) => ['account', account, 'resumes'] as const,
  resume: (account: string | null, id: string) =>
    ['account', account, 'resume', id] as const,
  details: (account: string | null) => ['account', account, 'resume'] as const,
  tags: (account: string | null) => ['account', account, 'tags'] as const,
  components: (account: string | null) =>
    ['account', account, 'components'] as const,
  consents: (account: string | null) =>
    ['account', account, 'consents'] as const
}

async function read<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new ApiError(response.status)
  return response.json()
}

export const resumesQuery = (account: string | null) => ({
  queryKey: queryKeys.resumes(account),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    read<ResumeListItem[]>('/api/resumes', signal),
  enabled: !!account
})

export const resumeQuery = (account: string | null, id: string) => ({
  queryKey: queryKeys.resume(account, id),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    read<SavedResume>(`/api/resumes/${id}`, signal)
})

export const tagsQuery = (account: string | null) => ({
  queryKey: queryKeys.tags(account),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    read<TagItem[]>('/api/tags', signal),
  enabled: !!account
})

export const componentsQuery = (account: string | null) => ({
  queryKey: queryKeys.components(account),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    read<ResumeComponent[]>('/api/components', signal),
  enabled: !!account
})

// The apps this account allowed through MCP sign-in, from Better Auth.
export const consentsQuery = (account: string | null) => ({
  queryKey: queryKeys.consents(account),
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    read<Consent[]>('/api/auth/oauth2/get-consents', signal),
  staleTime: Infinity,
  // A late answer would pop the Claude card up over a list already in use.
  retry: false
})
