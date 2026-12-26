import { SearchIcon } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

interface SearchFieldProps {
  // Also its name for screen readers.
  placeholder: string
  value: string
  onChange: (value: string) => void
  className?: string
}

export function SearchField({
  placeholder,
  value,
  onChange,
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
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-[2.875rem] w-full rounded-app-button bg-app-control pl-[38px] pr-3.5 text-base text-white transition-[background-color,box-shadow] duration-200 placeholder:text-slate-400 hover:bg-app-controlHover focus:outline-none focus:ring-2 focus:ring-ring sm:h-[2.375rem] sm:text-sm"
      />
    </label>
  )
}
