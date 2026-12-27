import Image from 'next/image'
import { useFormContext, Controller } from 'react-hook-form'
import clsx from 'clsx'

import { FormSection } from './FormSection'
import { TEMPLATES } from '../../../../lib/templates/constants'

import { FormValues } from '../../../../types'

export function TemplatesSection() {
  const { control } = useFormContext<FormValues>()

  return (
    <FormSection title="Choose a Template">
      <div className="grid grid-cols-2 gap-[13px]">
        {TEMPLATES.map((templateId) => (
          <Controller
            key={templateId}
            control={control}
            name="selectedTemplate"
            render={({ field }) => (
              <label className="group relative block h-full cursor-pointer">
                <input
                  type="radio"
                  className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  onChange={() => field.onChange(templateId)}
                  value={templateId}
                  checked={field.value === templateId}
                />
                <div
                  className={clsx(
                    'flex h-full flex-col rounded-app-card bg-app-surfaceElevated p-2.5 pb-[11px] transition-[transform,box-shadow] duration-300 ease-smooth peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[5px] peer-focus-visible:outline-ring motion-safe:group-hover:-translate-y-[3px]',
                    field.value === templateId && 'ring-[3px] ring-white'
                  )}
                >
                  {/* Previews are Letter or A4, so white fills the rest of the
                      taller card in a row and the labels line up */}
                  <div className="flex-1 overflow-hidden rounded-app-inner bg-white">
                    <Image
                      src={`/templates/previews/template${templateId}.png`}
                      alt={`Template ${templateId}`}
                      width={400}
                      height={560}
                      className="w-full h-auto"
                      loading="lazy"
                    />
                  </div>
                  <div className="pt-2.5 text-center text-sm font-semibold text-white">
                    Template {templateId}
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
