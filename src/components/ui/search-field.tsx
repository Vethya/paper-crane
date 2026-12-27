import { SearchIcon } from '@/components/ui/icons'
import { fieldClasses } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SearchFieldProps {
  // Also its name for screen readers.
  placeholder: string
  value: string
  onChange: (value: string) => void
  autoFocus?: boolean
  className?: string
}

export function SearchField({
  placeholder,
  value,
  onChange,
  autoFocus,
  className
}: SearchFieldProps) {
  return (
    <label className={cn('group relative block', className)}>
      <SearchIcon
        size={17}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-white"
      />
      <input
        type="search"
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(fieldClasses, 'h-[2.875rem] pl-[38px] sm:h-[2.375rem]')}
      />
    </label>
  )
}
