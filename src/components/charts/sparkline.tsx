import { useId } from 'react'
import { cn } from '@/lib/utils'

export interface SparklineProps {
  values: readonly number[]
  /** Accessible summary of what the line shows. */
  label: string
  /** Size and series colour, e.g. "h-10 text-chart-1" (the line uses currentColor). */
  className?: string
  /** Soft wash under the line. */
  area?: boolean
  /** Ring around the end dot in the colour of the surface it sits on. */
  ringClassName?: string
  /** Accent colour for the current period's dot (defaults to the line colour). */
  dotClassName?: string
}

/**
 * Small trend line for stat tiles: scaled to its own min–max, the latest value marked
 * with a dot. Time runs with the page (right → left in Arabic).
 */
export function Sparkline({
  values,
  label,
  className,
  area = true,
  ringClassName = 'ring-card',
  dotClassName = 'bg-current',
}: SparklineProps) {
  const gradientId = `spark${useId().replace(/:/g, '')}`
  if (values.length < 2) return null
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo
  const last = values.length - 1
  const x = (i: number) => (i / last) * 100
  // 8% headroom so the 2px line never touches the edges
  const y = (v: number) => (span === 0 ? 50 : 92 - ((v - lo) / span) * 84)
  const line = `M${values.map((v, i) => `${x(i).toFixed(2)},${y(v).toFixed(2)}`).join('L')}`
  const zero = lo < 0 && hi > 0 ? y(0) : null

  return (
    <div role="img" aria-label={label} className={cn('relative h-10 w-full', className)}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
        className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity={0.18} />
            <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
          </linearGradient>
        </defs>
        {zero !== null && (
          <line
            x1="0"
            x2="100"
            y1={zero}
            y2={zero}
            stroke="currentColor"
            strokeOpacity={0.3}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        )}
        {area && <path d={`${line}L100,100L0,100Z`} fill={`url(#${gradientId})`} />}
        <path
          d={line}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        aria-hidden
        className={cn(
          'absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 rtl:translate-x-1/2',
          dotClassName,
          ringClassName,
        )}
        style={{ insetInlineStart: `${x(last)}%`, top: `${y(values[last] ?? 0)}%` }}
      />
    </div>
  )
}
