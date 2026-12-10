import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  /** Show only the icon (the label stays as the accessible name and tooltip). */
  iconOnly?: boolean
  /** Language of the label when it differs from the UI's (e.g. a language's own name). */
  lang?: string
}

interface SegmentedControlProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: readonly SegmentedOption<T>[]
  /** Accessible name of the group. */
  label: string
  className?: string
}

/** Small pill switch between a few views (toggle buttons; the active one is pressed). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5', className)}
    >
      {options.map((option) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={option.iconOnly ? option.label : undefined}
            title={option.iconOnly ? option.label : undefined}
            lang={option.lang}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
              option.iconOnly && 'w-7 px-0',
              active && 'bg-background text-foreground shadow-xs dark:bg-input/60',
            )}
          >
            {Icon && <Icon className="size-3.5" aria-hidden />}
            {!option.iconOnly && option.label}
          </button>
        )
      })}
    </div>
  )
}
