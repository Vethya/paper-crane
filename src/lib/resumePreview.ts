import { SECTION_LABELS } from './sectionOrder'
import { TEMPLATE1, TEMPLATES, type TemplateId } from './templates/constants'

type SectionId = 'projects' | 'work' | 'skills'

export type ResumePreview = {
  template: TemplateId
  name?: string
  contact?: string
  sections: { id: SectionId; heading: string; text: string }[]
}

type Text = string | null

type PreviewContent = {
  basics?: {
    name?: Text
    email?: Text
    location?: { address?: Text } | null
  } | null
  headings?: { work?: Text; skills?: Text; projects?: Text } | null
  work?: readonly { position?: Text; company?: Text }[] | null
  skills?: readonly { keywords?: readonly Text[] | null }[] | null
  projects?: readonly { name?: Text }[] | null
  selectedTemplate?: number | null
}

// The card shows a few short lines per section, so longer text is never seen.
const MAX_TEXT = 160

function clean(value: unknown) {
  return (typeof value === 'string' && value.trim()) || undefined
}

function joinText(values: unknown[], separator: string) {
  return values.map(clean).filter(Boolean).join(separator)
}

function list<T>(value: readonly T[] | null | undefined): readonly T[] {
  return Array.isArray(value) ? value : []
}

// Copies of one resume share the name, contact line, and section headings.
// Projects and skills are what people tailor, so the preview shows their text.
// Job titles stand in when there are no projects.
export function resumePreview(content?: PreviewContent | null): ResumePreview {
  const basics = content?.basics
  const name = clean(basics?.name)
  const contact = joinText([basics?.email, basics?.location?.address], ' · ')

  const projects = list(content?.projects).map((project) => project?.name)
  const jobs = list(content?.work).map(
    (job) => clean(job?.position) ?? job?.company
  )
  const skills = list(content?.skills).flatMap((skill) => list(skill?.keywords))

  const section = (id: SectionId, values: unknown[], separator: string) => {
    const text = joinText(values, separator).slice(0, MAX_TEXT)
    const heading = clean(content?.headings?.[id]) ?? SECTION_LABELS[id]
    return text ? [{ id, heading, text }] : []
  }
  const projectSection = section('projects', projects, ' · ')
  // The PDF also falls back to template 1 for a missing or unknown template.
  const template =
    TEMPLATES.find((id) => id === content?.selectedTemplate) ?? TEMPLATE1

  return {
    template,
    ...(name ? { name } : {}),
    ...(contact ? { contact } : {}),
    sections: [
      ...(projectSection.length
        ? projectSection
        : section('work', jobs, ' · ')),
      ...section('skills', skills, ', ')
    ]
  }
}
