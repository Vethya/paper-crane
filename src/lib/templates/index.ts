import template1 from './template1'
import template2 from './template2'
import template3 from './template3'
import template4 from './template4'
import template5 from './template5'
import template6 from './template6'
import template7 from './template7'
import template8 from './template8'
import template9 from './template9'
import template10 from './template10'
import template11 from './template11'
import template12 from './template12'
import template13 from './template13'
import template14 from './template14'
import {
  TEMPLATE1,
  TEMPLATE2,
  TEMPLATE3,
  TEMPLATE4,
  TEMPLATE5,
  TEMPLATE6,
  TEMPLATE7,
  TEMPLATE8,
  TEMPLATE9,
  TEMPLATE10,
  TEMPLATE11,
  TEMPLATE12,
  TEMPLATE13,
  TEMPLATE14
} from './constants'
import { FormValues, TemplateData } from '../../types'
import { boldify, esc } from './escape'
import { normalizeSections } from '../sectionOrder'
import { supportsPhoto } from './photo'
import {
  STYLED_BUNDLES,
  STYLED_FONTS,
  STYLED_PACKAGES,
  TEMPLATE10_FONTS
} from './styled'

const STYLED_TEMPLATES: Record<number, (data: FormValues) => string> = {
  [TEMPLATE10]: template10,
  [TEMPLATE11]: template11,
  [TEMPLATE12]: template12,
  [TEMPLATE13]: template13,
  [TEMPLATE14]: template14
}

function boldEscaped(value: string | undefined) {
  return value === undefined ? undefined : boldify(esc(value))
}

function sanitizeFormValues(data: FormValues): FormValues {
  return {
    ...data,
    sections: normalizeSections(data.sections),
    headings: Object.fromEntries(
      Object.entries(data.headings ?? {}).map(([key, value]) => [
        key,
        esc(value)
      ])
    ),
    basics: data.basics
      ? {
          ...data.basics,
          name: esc(data.basics.name),
          email: esc(data.basics.email),
          phone: esc(data.basics.phone),
          location: data.basics.location
            ? {
                ...data.basics.location,
                address: esc(data.basics.location.address)
              }
            : undefined,
          // website is escaped where it is used, by href()
          // One paragraph, so it is safe inside any LaTeX command
          summary: boldEscaped(
            data.basics.summary
              ?.split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .join(' ')
          ),
          image: undefined
        }
      : undefined,
    work: (() => {
      const arr = data.work
        ?.map((job) => ({
          ...job,
          company: esc(job.company),
          position: esc(job.position),
          location: esc(job.location),
          startDate: esc(job.startDate),
          endDate: esc(job.endDate),
          // A new row is blank until the user types in it.
          highlights: job.highlights
            .filter((highlight) => highlight?.trim())
            .map((highlight) => boldEscaped(highlight) ?? '')
        }))
        .filter(
          (j) =>
            j.company ||
            j.position ||
            j.startDate ||
            j.endDate ||
            j.location ||
            j.highlights.some(Boolean)
        )
      return arr?.length ? arr : undefined
    })(),
    education: (() => {
      const arr = data.education
        ?.map((edu) => ({
          ...edu,
          institution: esc(edu.institution),
          area: esc(edu.area),
          studyType: esc(edu.studyType),
          score: esc(edu.score),
          startDate: esc(edu.startDate),
          endDate: esc(edu.endDate),
          location: esc(edu.location)
        }))
        .filter(
          (e) =>
            e.institution ||
            e.area ||
            e.studyType ||
            e.startDate ||
            e.endDate ||
            e.score ||
            e.location
        )
      return arr?.length ? arr : undefined
    })(),
    awards: (() => {
      const arr = data.awards
        ?.map((award) => ({
          ...award,
          title: esc(award.title),
          date: esc(award.date),
          awarder: esc(award.awarder),
          summary: boldEscaped(award.summary)
        }))
        .filter((a) => a.title || a.date || a.awarder || a.summary)
      return arr?.length ? arr : undefined
    })(),
    skills: (() => {
      const arr = data.skills
        ?.map((skill) => ({
          ...skill,
          name: esc(skill.name),
          keywords: skill.keywords
            ?.filter((k) => k?.trim())
            .map((k) => esc(k) as string)
        }))
        .filter((s) => s.name || s.keywords?.some(Boolean))
      return arr?.length ? arr : undefined
    })(),
    projects: (() => {
      const arr = data.projects
        ?.map((project) => ({
          ...project,
          name: esc(project.name),
          description: boldEscaped(project.description),
          keywords: project.keywords
            ?.filter((k) => k?.trim())
            .map((k) => esc(k) as string)
          // url is escaped where it is used, by href()
        }))
        .filter(
          (p) => p.name || p.description || p.url || p.keywords?.some(Boolean)
        )
      return arr?.length ? arr : undefined
    })()
  }
}

/**
 * Generates the LaTeX document based on the selected template
 * as well as the necessary options needed for it to create a pdf.
 *
 * @param data - The form data from the request body.
 *
 * @return The generated LaTeX document as well as its additional opts.
 */
export default function getTemplateData(
  data: FormValues,
  photo?: string | null
): TemplateData {
  const sanitized = sanitizeFormValues(data)
  if (!photo || !supportsPhoto(data.selectedTemplate))
    return buildTemplate(sanitized)
  const { texDoc, opts } = buildTemplate({
    ...sanitized,
    basics: { ...sanitized.basics, image: photo }
  })
  return { texDoc, opts: { ...opts, photo } }
}

function buildTemplate(data: FormValues): TemplateData {
  switch (data.selectedTemplate) {
    case TEMPLATE1:
      return {
        texDoc: template1(data),
        opts: {
          cmd: 'pdflatex'
        }
      }

    case TEMPLATE2:
      return {
        texDoc: template2(data),
        opts: {
          cmd: 'xelatex',
          bundles: [
            'tex-latex-misc',
            'graphics',
            'xcolor',
            'utils',
            'typography',
            'amsmath',
            'hyperref',
            'tex-generic'
          ],
          packages: ['enumitem', 'ragged2e', 'xifthen', 'setspace', 'parskip'],
          inputs: [
            '/templates/template2/awesome-cv.cls',
            '/templates/template2/fontawesome.sty',
            // Default unicode-math font, not in Siglum's bundles
            '/templates/template2/latinmodern-math.otf'
          ],
          fonts: [
            '/templates/template2/fonts/FontAwesome.otf',
            '/templates/template2/fonts/Roboto-Bold.ttf',
            '/templates/template2/fonts/Roboto-BoldItalic.ttf',
            '/templates/template2/fonts/Roboto-Italic.ttf',
            '/templates/template2/fonts/Roboto-Light.ttf',
            '/templates/template2/fonts/Roboto-LightItalic.ttf',
            '/templates/template2/fonts/Roboto-Medium.ttf',
            '/templates/template2/fonts/Roboto-MediumItalic.ttf',
            '/templates/template2/fonts/Roboto-Regular.ttf',
            '/templates/template2/fonts/Roboto-Thin.ttf',
            '/templates/template2/fonts/Roboto-ThinItalic.ttf',
            '/templates/template2/fonts/SourceSansPro-Bold.otf',
            '/templates/template2/fonts/SourceSansPro-BoldIt.otf',
            '/templates/template2/fonts/SourceSansPro-It.otf',
            '/templates/template2/fonts/SourceSansPro-Light.otf',
            '/templates/template2/fonts/SourceSansPro-LightIt.otf',
            '/templates/template2/fonts/SourceSansPro-Regular.otf',
            '/templates/template2/fonts/SourceSansPro-Semibold.otf',
            '/templates/template2/fonts/SourceSansPro-SemiboldIt.otf'
          ]
        }
      }

    case TEMPLATE3:
      return {
        texDoc: template3(data),
        opts: {
          cmd: 'pdflatex',
          packages: ['enumitem', 'framed', 'tocloft', 'xcolor']
        }
      }

    case TEMPLATE4:
      return {
        texDoc: template4(data),
        opts: {
          cmd: 'xelatex',
          bundles: [
            'tex-latex-misc',
            'graphics',
            'xcolor',
            'hyperref',
            'tex-generic',
            'babel',
            'typography'
          ],
          packages: [
            'titlesec',
            'textpos',
            'isodate',
            'xltxtra',
            'xunicode',
            'tipa'
          ],
          inputs: ['/templates/template4/deedy-resume-openfont.cls'],
          fonts: [
            '/templates/template4/fonts/Raleway-Bold.otf',
            '/templates/template4/fonts/Raleway-ExtraBold.otf',
            '/templates/template4/fonts/Raleway-ExtraLight.otf',
            '/templates/template4/fonts/Raleway-Heavy.otf',
            '/templates/template4/fonts/Raleway-Light.otf',
            '/templates/template4/fonts/Raleway-Medium.otf',
            '/templates/template4/fonts/Raleway-Regular.otf',
            '/templates/template4/fonts/Raleway-SemiBold.otf',
            '/templates/template4/fonts/Raleway-Thin.otf'
          ]
        }
      }

    case TEMPLATE5:
      return {
        texDoc: template5(data),
        opts: {
          cmd: 'xelatex',
          bundles: ['fonts-lm-type1'],
          packages: ['hyphenat'],
          inputs: [
            '/templates/template5/helvetica.sty',
            '/templates/template5/res.cls'
          ]
        }
      }

    case TEMPLATE6:
      return {
        texDoc: template6(data),
        opts: {
          cmd: 'xelatex',
          bundles: ['typography', 'utils'],
          packages: ['koma-script', 'enumitem'],
          inputs: [
            '/templates/template6/custom-command.tex',
            '/templates/template6/minimal-resume-config.tex',
            '/templates/template6/minimal-resume.sty'
          ],
          fonts: [
            '/templates/template6/fonts/CrimsonText-Bold.ttf',
            '/templates/template6/fonts/CrimsonText-BoldItalic.ttf',
            '/templates/template6/fonts/CrimsonText-Italic.ttf',
            '/templates/template6/fonts/CrimsonText-Regular.ttf',
            '/templates/template6/fonts/CrimsonText-Roman.ttf',
            '/templates/template6/fonts/CrimsonText-SemiBold.ttf',
            '/templates/template6/fonts/CrimsonText-SemiBoldItalic.ttf',
            '/templates/template6/fonts/Montserrat-Bold.ttf',
            '/templates/template6/fonts/Montserrat-Light.otf',
            '/templates/template6/fonts/Montserrat-Regular.ttf'
          ]
        }
      }

    case TEMPLATE7:
      return {
        texDoc: template7(data),
        opts: {
          cmd: 'pdflatex',
          bundles: ['xcolor', 'utils', 'typography', 'tex-generic'],
          packages: ['marvosym'],
          inputs: [
            '/templates/template7/collection.sty',
            '/templates/template7/moderncv.cls',
            '/templates/template7/moderncvcompatibility.sty',
            '/templates/template7/moderncvcolorblue.sty',
            '/templates/template7/moderncviconsletters.sty',
            '/templates/template7/moderncviconsmarvosym.sty',
            '/templates/template7/moderncvstyleclassic.sty',
            '/templates/template7/tweaklist.sty'
          ]
        }
      }

    case TEMPLATE8:
      return {
        texDoc: template8(data),
        opts: {
          cmd: 'xelatex',
          bundles: ['typography', 'utils'],
          packages: ['parskip', 'tabu', 'changepage', 'enumitem'],
          inputs: ['/templates/template8/mcdowellcv.cls']
        }
      }

    case TEMPLATE9:
      return {
        texDoc: template9(data),
        opts: {
          cmd: 'pdflatex',
          packages: ['sectsty', 'xcolor', 'helvetic']
        }
      }

    case TEMPLATE10:
    case TEMPLATE11:
    case TEMPLATE12:
    case TEMPLATE13:
    case TEMPLATE14:
      return {
        texDoc: STYLED_TEMPLATES[data.selectedTemplate](data),
        opts: {
          cmd: 'xelatex',
          bundles: STYLED_BUNDLES,
          packages: STYLED_PACKAGES,
          fonts:
            data.selectedTemplate === TEMPLATE10
              ? TEMPLATE10_FONTS
              : STYLED_FONTS
        }
      }

    default:
      return {
        texDoc: template1(data),
        opts: {
          cmd: 'pdflatex'
        }
      }
  }
}
