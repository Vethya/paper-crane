import { z } from 'zod'

const items = z.array(z.object({}).passthrough()).optional()

export const resumeImportSchema = z
  .object({
    basics: z.object({}).passthrough().optional(),
    work: items,
    education: items,
    awards: items,
    skills: items,
    projects: items,
    headings: z.record(z.string(), z.string()).optional(),
    sections: z
      .array(
        z.enum(['profile', 'education', 'work', 'skills', 'projects', 'awards'])
      )
      .optional(),
    selectedTemplate: z.number().optional()
  })
  .passthrough()
  .refine(
    (resume) =>
      [
        'basics',
        'work',
        'education',
        'awards',
        'skills',
        'projects',
        'headings',
        'sections',
        'selectedTemplate'
      ].some((key) => key in resume),
    'Resume JSON must include at least one supported resume field.'
  )
