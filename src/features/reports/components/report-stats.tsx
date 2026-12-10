import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Headline figures above a report. Screen only: the printed report keeps the tables. */
export function ReportStats({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('no-print grid gap-3 sm:grid-cols-2 xl:grid-cols-4', className)}>
      {children}
    </div>
  )
}

const TONES = {
  default: { chip: 'bg-primary/8 text-primary dark:bg-primary/15', value: '', border: '' },
  trust: { chip: 'bg-trust/12 text-trust', value: 'text-trust', border: 'border-trust/30' },
  success: { chip: 'bg-success/12 text-success', value: 'text-success', border: '' },
  destructive: {
    chip: 'bg-destructive/10 text-destructive',
    value: 'text-destructive',
    border: 'border-destructive/30',
  },
} as const

export interface ReportStatProps {
  label: string
  value: ReactNode
  /** Muted line under the value (period, share, comparison…). */
  note?: ReactNode
  icon?: LucideIcon
  tone?: keyof typeof TONES
  /** Optional small visual under the figures (meter, segmented bar…). */
  children?: ReactNode
  className?: string
}

/** One headline figure: label and icon, the value, then an optional note and visual. */
export function ReportStat({
  label,
  value,
  note,
  icon: Icon,
  tone = 'default',
  children,
  className,
}: ReportStatProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-xs',
        TONES[tone].border,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon && (
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-lg',
              TONES[tone].chip,
            )}
          >
            <Icon className="size-3.5" aria-hidden />
          </span>
        )}
      </div>
      <p
        className={cn('text-xl font-semibold tracking-tight whitespace-nowrap', TONES[tone].value)}
      >
        {value}
      </p>
      {note && <div className="text-xs text-muted-foreground">{note}</div>}
      {children && <div className="mt-auto pt-1">{children}</div>}
    </div>
  )
}
