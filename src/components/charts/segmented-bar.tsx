import { cn } from '@/lib/utils'

export interface Segment {
  key: string
  value: number
  /** Fill colour class, e.g. "bg-aging-1". */
  className: string
  /** Name and figure for the hover title. */
  label: string
}

/**
 * Thin segmented bar: one whole split into parts, read beside a list that carries the
 * figures. Parts are separated by a 2px surface gap; zero parts draw nothing.
 */
export function SegmentedBar({
  segments,
  label,
  className,
}: {
  segments: readonly Segment[]
  /** Accessible summary (every part's name and share). */
  label: string
  className?: string
}) {
  const visible = segments.filter((s) => s.value > 0)
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        'flex h-2 w-full gap-0.5 overflow-hidden rounded-full',
        visible.length === 0 && 'bg-muted',
        className,
      )}
    >
      {visible.map((s) => (
        <div
          key={s.key}
          title={s.label}
          className={cn('h-full min-w-1', s.className)}
          style={{ flex: `${s.value} 1 0%` }}
        />
      ))}
    </div>
  )
}
