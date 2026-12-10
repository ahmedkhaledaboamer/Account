import { BarChart3Icon, TableIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ErrorState, Money, SegmentedControl } from '@/components/common'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useMonthlyPerformance, type MonthlyPerformance } from '@/features/reports'
import { niceTicks } from '@/lib/chart-scale'
import { L, t } from '@/lib/i18n'
import { fils, sumBy, toDirhams, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { TREND_MONTHS } from '../types'
import { compactTick, monthLabel } from './chart-utils'

/** Plot height in px (the x-axis labels sit below it, outside this box). */
const PLOT_HEIGHT = 220

const SERIES = [
  { key: 'revenue', label: L('الإيرادات', 'Revenue'), swatch: 'bg-chart-1' },
  { key: 'expenses', label: L('المصروفات', 'Expenses'), swatch: 'bg-chart-2' },
] as const

type Span = '6' | '12'
type View = 'chart' | 'table'

/**
 * Revenue vs expenses per month: grouped columns (two series, one axis) from a single
 * baseline; time runs with the page (right → left in Arabic). Every value is also in
 * the table view, so the tooltip never gates anything.
 */
export function RevenueExpenseChart({ today, className }: { today: ISODate; className?: string }) {
  const query = useMonthlyPerformance(TREND_MONTHS, today)
  const [span, setSpan] = useState<Span>('12')
  const [view, setView] = useState<View>('chart')
  const months = query.data?.slice(-Number(span))

  return (
    <Card className={cn('gap-5', className)}>
      <CardHeader>
        <CardTitle>{t('الإيرادات مقابل المصروفات', 'Revenue vs expenses')}</CardTitle>
        <CardDescription>
          {t('من القيود المرحّلة (أساس الاستحقاق)', 'From posted entries (accrual basis)')}
        </CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-2">
          <SegmentedControl<Span>
            label={t('الفترة', 'Period')}
            value={span}
            onChange={setSpan}
            options={[
              { value: '6', label: t('6 أشهر', '6 months') },
              { value: '12', label: t('12 شهرًا', '12 months') },
            ]}
          />
          <SegmentedControl<View>
            label={t('طريقة العرض', 'View')}
            value={view}
            onChange={setView}
            options={[
              {
                value: 'chart',
                label: t('رسم بياني', 'Chart'),
                icon: BarChart3Icon,
                iconOnly: true,
              },
              { value: 'table', label: t('جدول', 'Table'), icon: TableIcon, iconOnly: true },
            ]}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !months ? (
          <ChartSkeleton />
        ) : months.every((m) => m.revenue === 0 && m.expenses === 0) ? (
          <EmptyState
            icon={BarChart3Icon}
            title={t('لا توجد إيرادات أو مصروفات بعد', 'No revenue or expenses yet')}
            description={t(
              'ستظهر هنا بمجرد ترحيل فواتير أو سندات صرف.',
              "They'll show here once invoices or payment vouchers are posted.",
            )}
            className="border-0"
          />
        ) : (
          // Refetches keep the previous frame (dimmed) instead of flashing a skeleton.
          <div className={cn('space-y-5 transition-opacity', query.isFetching && 'opacity-60')}>
            <Totals months={months} />
            {view === 'chart' ? (
              <Plot months={months} today={today} />
            ) : (
              <PerformanceTable months={months} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Legend that doubles as the period summary: each series with its total, then the net. */
function Totals({ months }: { months: MonthlyPerformance }) {
  const f = useFormat()
  const total = (key: 'revenue' | 'expenses' | 'net') => fils(sumBy(months, (m) => m[key]))
  const net = total('net')
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3" aria-label={t('مفتاح الرسم', 'Legend')}>
      {SERIES.map((s) => (
        <div key={s.key} className="space-y-0.5">
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden className={cn('size-2.5 rounded-[3px]', s.swatch)} />
            {t(s.label)}
          </dt>
          <dd className="text-lg font-semibold tracking-tight">{f.money(total(s.key))}</dd>
        </div>
      ))}
      <div className="space-y-0.5 border-s ps-8">
        <dt className="text-xs text-muted-foreground">
          {net < 0 ? t('صافي الخسارة', 'Net loss') : t('صافي الربح', 'Net profit')}
        </dt>
        <dd
          className={cn(
            'text-lg font-semibold tracking-tight',
            net < 0 ? 'text-destructive' : 'text-success',
          )}
        >
          {f.money(net)}
        </dd>
      </div>
    </dl>
  )
}

function Plot({ months, today }: { months: MonthlyPerformance; today: ISODate }) {
  const f = useFormat()
  const max = Math.max(0, ...months.flatMap((m) => [toDirhams(m.revenue), toDirhams(m.expenses)]))
  const ticks = niceTicks(max)
  const top = ticks.at(-1) || 1
  const pct = (amount: Fils) => `${(Math.max(0, toDirhams(amount)) / top) * 100}%`
  const dense = months.length > 8

  return (
    <div
      role="group"
      aria-label={t(
        'رسم بياني بالأعمدة: الإيرادات والمصروفات لكل شهر. التفاصيل في عرض الجدول.',
        'Column chart: revenue and expenses for each month. Details are in the table view.',
      )}
    >
      <div className="relative" style={{ height: PLOT_HEIGHT }}>
        {/* Gridlines (solid hairlines) + y-axis ticks on the start side. */}
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute inset-x-0 flex h-0 items-center"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            <span className="num w-10 shrink-0 pe-2 text-end text-[11px] text-muted-foreground">
              {compactTick(f, tick)}
            </span>
            <span
              className={cn(
                'h-px flex-1',
                tick === 0 ? 'bg-muted-foreground/40' : 'bg-border/70 dark:bg-border',
              )}
            />
          </div>
        ))}

        <div className="absolute inset-y-0 start-10 end-0 flex">
          {months.map((m) => {
            const current = today >= m.from && today <= m.to
            const label = t(
              `${f.monthYear(m.from)}: الإيرادات ${f.money(m.revenue)}، المصروفات ${f.money(m.expenses)}، الصافي ${f.money(m.net)}`,
              `${f.monthYear(m.from)}: revenue ${f.money(m.revenue)}, expenses ${f.money(m.expenses)}, net ${f.money(m.net)}`,
            )
            return (
              <Tooltip key={m.from}>
                <TooltipTrigger asChild>
                  {/* The whole month band is the hit target (larger than the bars). */}
                  <button
                    type="button"
                    aria-label={
                      current ? `${label} ${t('(الشهر الحالي)', '(current month)')}` : label
                    }
                    className="group relative flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 rounded-lg px-1 outline-none hover:bg-muted/70 focus-visible:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring sm:px-1.5"
                  >
                    {SERIES.map((s) => (
                      <span
                        key={s.key}
                        aria-hidden
                        className={cn(
                          'w-full max-w-5 rounded-t-[4px] transition-[height] duration-500 ease-out motion-reduce:transition-none',
                          s.swatch,
                        )}
                        style={{ height: pct(m[s.key]), minHeight: m[s.key] > 0 ? 2 : 0 }}
                      />
                    ))}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="min-w-48 p-0">
                  <MonthTooltip month={m} />
                </TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      </div>

      {/* X axis: month names, the current month emphasised. */}
      <div aria-hidden className="ms-10 mt-2 flex">
        {months.map((m) => {
          const current = today >= m.from && today <= m.to
          return (
            <span
              key={m.from}
              className={cn(
                'min-w-0 flex-1 truncate text-center text-[11px]',
                current ? 'font-semibold text-foreground' : 'text-muted-foreground',
              )}
            >
              {monthLabel(m.from, f, dense ? 'short' : 'long')}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function MonthTooltip({ month }: { month: MonthlyPerformance[number] }) {
  const f = useFormat()
  return (
    <div className="space-y-1.5 px-3 py-2 text-xs">
      <p className="font-medium">{f.monthYear(month.from)}</p>
      {SERIES.map((s) => (
        <p key={s.key} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2">
            <span aria-hidden className={cn('size-2.5 shrink-0 rounded-[2px]', s.swatch)} />
            <span className="opacity-80">{t(s.label)}</span>
          </span>
          <span className="num font-semibold">{f.money(month[s.key])}</span>
        </p>
      ))}
      <p className="flex items-center justify-between gap-4 border-t border-current/20 pt-1.5">
        <span className="opacity-80">{t('الصافي', 'Net')}</span>
        <span className="num font-semibold">{f.money(month.net)}</span>
      </p>
    </div>
  )
}

function PerformanceTable({ months }: { months: MonthlyPerformance }) {
  const f = useFormat()
  const total = (key: 'revenue' | 'expenses' | 'net') => fils(sumBy(months, (m) => m[key]))
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('الشهر', 'Month')}</TableHead>
          <TableHead className="text-end">{t('الإيرادات', 'Revenue')}</TableHead>
          <TableHead className="text-end">{t('المصروفات', 'Expenses')}</TableHead>
          <TableHead className="text-end">{t('الصافي', 'Net')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {months.map((m) => (
          <TableRow key={m.from}>
            <TableCell>{f.monthYear(m.from)}</TableCell>
            <TableCell className="text-end">
              <Money value={m.revenue} />
            </TableCell>
            <TableCell className="text-end">
              <Money value={m.expenses} />
            </TableCell>
            <TableCell className="text-end">
              <Money value={m.net} tone="signed" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>{t('الإجمالي', 'Total')}</TableCell>
          <TableCell className="text-end">
            <Money value={total('revenue')} />
          </TableCell>
          <TableCell className="text-end">
            <Money value={total('expenses')} />
          </TableCell>
          <TableCell className="text-end">
            <Money value={total('net')} tone="signed" />
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}

function ChartSkeleton() {
  return (
    <div aria-hidden className="space-y-5">
      <div className="flex gap-8">
        <Skeleton className="h-11 w-32" />
        <Skeleton className="h-11 w-32" />
        <Skeleton className="h-11 w-32" />
      </div>
      <div className="flex items-end gap-3 ps-10" style={{ height: PLOT_HEIGHT }}>
        {[55, 80, 40, 70, 90, 60, 45, 75, 65, 85, 50, 70].map((h, i) => (
          <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  )
}
