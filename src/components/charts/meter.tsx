import { cn } from '@/lib/utils'

/** A single ratio against its whole (0–100), on a lighter track of the same colour. */
export function Meter({
  value,
  label,
  valueText,
  fillClassName = 'bg-primary',
  trackClassName = 'bg-primary/15',
  className,
}: {
  value: number
  label: string
  valueText?: string
  fillClassName?: string
  trackClassName?: string
  className?: string
}) {
  const pct = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0))
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={valueText}
      className={cn('h-1.5 w-full overflow-hidden rounded-full', trackClassName, className)}
    >
      <div className={cn('h-full rounded-full', fillClassName)} style={{ width: `${pct}%` }} />
    </div>
  )
}
