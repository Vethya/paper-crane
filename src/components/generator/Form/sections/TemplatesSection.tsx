import Image from 'next/image'
import { useFormContext, Controller } from 'react-hook-form'
import clsx from 'clsx'

import { FormSection } from './FormSection'
import { TEMPLATES } from '../../../../lib/templates/constants'
import { supportsPhoto } from '../../../../lib/templates/photo'

import { FormValues } from '../../../../types'

export function TemplatesSection() {
  const { control } = useFormContext<FormValues>()

  return (
    <FormSection title="Choose a Template">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {TEMPLATES.map((templateId) => (
          <Controller
            key={templateId}
            control={control}
            name="selectedTemplate"
            render={({ field }) => (
              <label className="relative block h-full cursor-pointer rounded-app-small">
                <input
                  type="radio"
                  className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  onChange={() => field.onChange(templateId)}
                  value={templateId}
                  checked={field.value === templateId}
                />
                <div
                  className={clsx(
                    'flex h-full flex-col overflow-hidden rounded-app-small border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-app-surface',
                    field.value === templateId
                      ? 'border-primary'
                      : 'border-transparent'
                  )}
                >
                  {/* Previews are Letter or A4, so white fills the rest of the
                      taller card in a row and the labels line up */}
                  <div className="flex-1 bg-white">
                    <Image
                      src={`/templates/previews/template${templateId}.png`}
                      alt={`Template ${templateId}`}
                      width={400}
                      height={560}
                      className="w-full h-auto"
                      loading="lazy"
                    />
                  </div>
                  <div className="bg-app-surfaceElevated text-white text-center py-3 text-sm tracking-wider">
                    Template {templateId}
                    {supportsPhoto(templateId) && (
                      <span className="ml-2 rounded-app-small bg-app-control px-1.5 py-0.5 text-xs text-slate-300">
                        Photo
                      </span>
                    )}
                  </div>
                </div>
              </label>
            )}
          />
        ))}
      </div>
    </FormSection>
  )
}
