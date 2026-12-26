import { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { FieldPath, useFormContext } from 'react-hook-form'
import { FormValues } from '../../types'
import { onBoldKeyDown } from '../../lib/toggleBold'
import { fieldClasses, Input as FieldInput } from '../ui/input'
import { cn } from '../../lib/utils'

interface StyledTextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  className?: string
}

export function StyledTextarea({ className, ...props }: StyledTextareaProps) {
  return (
    <textarea
      className={cn(
        fieldClasses,
        'block min-h-[5.1875rem] resize-y py-[11px] leading-normal sm:leading-normal',
        className
      )}
      {...props}
    />
  )
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  name: FieldPath<FormValues>
}

export function Input({ name, ...inputProps }: InputProps) {
  const formContext = useFormContext<FormValues>()
  return <FieldInput {...inputProps} {...formContext.register(name)} />
}

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  name: FieldPath<FormValues>
  boldShortcut?: boolean
}

export function Textarea({
  name,
  boldShortcut = false,
  onKeyDown,
  ...textareaProps
}: TextareaProps) {
  const formContext = useFormContext<FormValues>()
  const field = formContext.register(name)
  return (
    <StyledTextarea
      {...textareaProps}
      {...field}
      onKeyDown={
        boldShortcut
          ? (event) => {
              onKeyDown?.(event)
              onBoldKeyDown(event, field.onChange)
            }
          : onKeyDown
      }
    />
  )
}
