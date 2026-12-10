import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface BarListItem {
  key: string
  label: ReactNode
  /** Bar length in display units (≥ 0). */
  value: number
  /** The row's figure, e.g. a formatted amount. */
  figure: ReactNode
  /** Muted note after the figure, e.g. the share. */
  note?: ReactNode
  /** Bar colour for this row when rows are different series (default: the list's). */
  barClassName?: string
}

export interface BarListProps {
  items: readonly BarListItem[]
  /** Accessible name of the list. */
  label: string
  /** One colour for every bar (ranked bars), e.g. "bg-chart-1". */
  barClassName?: string
  /** Scale against this instead of the largest value. */
  max?: number
  className?: string
}

/**
 * Ranked horizontal bars: the name and figure above a thin bar, all bars on one
 * baseline (square there, rounded at the data end).
 */
export function BarList({
  items,
  label,
  barClassName = 'bg-chart-1',
  max,
  className,
}: BarListProps) {
  const top = max ?? Math.max(0, ...items.map((i) => i.value))
  return (
    <ul aria-label={label} className={cn('space-y-3.5', className)}>
      {items.map((item) => (
        <li key={item.key} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{item.label}</span>
            <span className="shrink-0 font-medium">
              {item.figure}
              {item.note !== undefined && (
                <span className="ms-1.5 text-xs font-normal text-muted-foreground">
                  {item.note}
                </span>
              )}
            </span>
          </div>
          <div aria-hidden className="h-2">
            <div
              className={cn('h-full rounded-e-[4px]', item.barClassName ?? barClassName)}
              style={{
                width: top > 0 && item.value > 0 ? `max(2px, ${(item.value / top) * 100}%)` : '0',
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
