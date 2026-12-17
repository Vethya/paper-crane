import {
  normalizeSections,
  SECTION_LABELS,
  type SectionId
} from './sectionOrder'

export type ResumePreview = {
  name?: string
  contact?: string
  sections: string[]
}

type EntrySection = Exclude<SectionId, 'profile'>

type PreviewContent = {
  basics?: {
    name?: string | null
    email?: string | null
    location?: { address?: string | null } | null
  } | null
  headings?: Partial<Record<EntrySection, string | null>> | null
  sections?: readonly string[] | null
  education?: readonly unknown[] | null
  work?: readonly unknown[] | null
  skills?: readonly unknown[] | null
  projects?: readonly unknown[] | null
  awards?: readonly unknown[] | null
}

function clean(value: string | null | undefined) {
  if (typeof value !== 'string') return
  const trimmed = value.trim()
  return trimmed || undefined
}

function sectionLabel(
  section: EntrySection,
  headings: PreviewContent['headings']
) {
  return clean(headings?.[section]) ?? SECTION_LABELS[section]
}

// The name and contact line are the profile block, so it has no heading here.
export function resumePreview(content?: PreviewContent | null): ResumePreview {
  const basics = content?.basics
  const name = clean(basics?.name)
  const contact = [clean(basics?.email), clean(basics?.location?.address)]
    .filter((part) => part !== undefined)
    .join(' · ')

  const sections = normalizeSections(content?.sections).flatMap((section) => {
    if (section === 'profile') return []
    const entries = content?.[section]
    if (!Array.isArray(entries) || entries.length === 0) return []
    return [sectionLabel(section, content?.headings)]
  })

  return {
    ...(name ? { name } : {}),
    ...(contact ? { contact } : {}),
    sections
  }
}
