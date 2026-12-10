import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from 'lucide-react'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'

export interface DeltaProps {
  /** Relative change (0.12 = +12%); null hides the badge (nothing to compare with). */
  change: number | null
  /** Whether a rise is good news (cash) or bad news (overdue fees). */
  upIsGood?: boolean
  /** What it is compared with, e.g. "vs end of last month". */
  context: string
  /** On the dark brand surface. */
  inverted?: boolean
  className?: string
}

/** Signed change badge: the arrow and sign carry the direction, colour says good or bad. */
export function Delta({ change, upIsGood = true, context, inverted, className }: DeltaProps) {
  const f = useFormat()
  if (change === null || !Number.isFinite(change)) return null
  const flat = Math.abs(change) < 0.0005
  const up = change > 0
  const good = flat ? null : up === upIsGood
  const Icon = flat ? MinusIcon : up ? TrendingUpIcon : TrendingDownIcon
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1.5 text-xs', className)}>
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-medium',
          inverted
            ? 'bg-white/12 text-white'
            : good === null
              ? 'bg-muted text-muted-foreground'
              : good
                ? 'bg-success/12 text-success'
                : 'bg-destructive/10 text-destructive',
        )}
      >
        <Icon className="size-3.5 rtl:-scale-x-100" aria-hidden />
        <span className="num" dir="ltr">
          {up ? '+' : flat ? '' : '−'}
          {f.percent(Math.abs(change) * 100, 1)}
        </span>
      </span>
      <span className={inverted ? 'text-white/65' : 'text-muted-foreground'}>{context}</span>
    </span>
  )
}
