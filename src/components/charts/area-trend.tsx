import { useId, type ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { niceScale } from '@/lib/chart-scale'
import { cn } from '@/lib/utils'

export interface TrendPoint {
  key: string
  /** Short x-axis label (e.g. a month). */
  label: string
  /** Plotted value in display units (e.g. dirhams). */
  value: number
  /** Screen-reader and default tooltip text, e.g. "Nov 2026: AED 98,000.00". */
  description: string
  tooltip?: ReactNode
  /** Emphasise this x label (the current period). */
  current?: boolean
}

export interface AreaTrendProps {
  points: readonly TrendPoint[]
  /** Accessible name of the chart. */
  label: string
  formatTick: (value: number) => string
  /** Plot height in px; the x-axis labels sit below it. */
  height?: number
  /** Series colour as a text-colour class (the line uses currentColor). */
  className?: string
  /** On the dark brand surface: light grid, ticks and labels. */
  inverted?: boolean
}

/**
 * Single-series area chart with a zero baseline, hairline grid and a crosshair that
 * snaps to each period (hover or keyboard focus shows the tooltip). Time runs with the
 * page: right → left in Arabic.
 */
export function AreaTrend({
  points,
  label,
  formatTick,
  height = 150,
  className,
  inverted = false,
}: AreaTrendProps) {
  const gradientId = `trend${useId().replace(/:/g, '')}`
  const ticks = niceScale(points.map((p) => p.value))
  const lo = ticks[0] ?? 0
  const span = (ticks.at(-1) ?? 1) - lo || 1
  const n = points.length
  const x = (i: number) => ((i + 0.5) / n) * 100
  const y = (v: number) => 100 - ((v - lo) / span) * 100
  const coords = points.map((p, i) => `${x(i).toFixed(2)},${y(p.value).toFixed(2)}`)
  const line = coords.length > 0 ? `M${coords.join('L')}` : ''
  const base = y(0)
  const area = coords.length > 0 ? `${line}L${x(n - 1)},${base}L${x(0)},${base}Z` : ''

  return (
    <figure role="group" aria-label={label} className="w-full">
      <div className="relative" style={{ height }}>
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute inset-x-0 flex h-0 items-center"
            style={{ bottom: `${((tick - lo) / span) * 100}%` }}
          >
            <span
              className={cn(
                'num w-10 shrink-0 pe-2 text-end text-[11px]',
                inverted ? 'text-white/55' : 'text-muted-foreground',
              )}
            >
              {formatTick(tick)}
            </span>
            <span
              className={cn(
                'h-px flex-1',
                tick === 0
                  ? inverted
                    ? 'bg-white/30'
                    : 'bg-muted-foreground/40'
                  : inverted
                    ? 'bg-white/10'
                    : 'bg-border',
              )}
            />
          </div>
        ))}

        <div className={cn('absolute inset-y-0 start-10 end-0', className)}>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity={inverted ? 0.3 : 0.16} />
                <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gradientId})`} />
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

          {/* One hit band per period: bigger than the line, it carries the crosshair. */}
          <div className="absolute inset-0 flex">
            {points.map((p, i) => (
              <Tooltip key={p.key}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={p.description}
                    className="group relative h-full min-w-0 flex-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-y-0 start-1/2 w-px opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
                        inverted ? 'bg-white/45' : 'bg-foreground/25',
                      )}
                    />
                    <span
                      aria-hidden
                      className={cn(
                        'absolute start-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current ring-2 transition-opacity rtl:translate-x-1/2',
                        inverted ? 'ring-hero-to' : 'ring-card',
                        i === n - 1
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
                      )}
                      style={{ top: `${y(p.value)}%` }}
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">{p.tooltip ?? p.description}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>
      </div>

      <div aria-hidden className="ms-10 mt-2 flex">
        {points.map((p) => (
          <span
            key={p.key}
            className={cn(
              'min-w-0 flex-1 truncate text-center text-[11px]',
              inverted
                ? p.current
                  ? 'font-semibold text-white'
                  : 'text-white/60'
                : p.current
                  ? 'font-semibold text-foreground'
                  : 'text-muted-foreground',
            )}
          >
            {p.label}
          </span>
        ))}
      </div>
    </figure>
  )
}
