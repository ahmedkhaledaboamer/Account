import type { LucideIcon } from 'lucide-react'
import {
  CheckCircle2Icon,
  PiggyBankIcon,
  ReceiptTextIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  WalletIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Delta, Meter, Sparkline } from '@/components/charts'
import { Money } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { useInvoices } from '@/features/invoices'
import { useFiscalYear, useMonthlyPerformance, useMonthlyPositions } from '@/features/reports'
import { relativeChange } from '@/lib/chart-scale'
import { plural, t } from '@/lib/i18n'
import { fils, sumBy, toDirhams } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { overdueSummary } from '../hooks/dashboard-model'
import { TREND_MONTHS, type DashboardLinkComponent, type DashboardTarget } from '../types'

const INVOICE_FORMS = plural(
  { one: 'فاتورة واحدة', two: 'فاتورتين', few: 'فواتير', many: 'فاتورة' },
  { one: 'invoice', other: 'invoices' },
)

interface KpiTilesProps {
  today: ISODate
  LinkComponent: DashboardLinkComponent
}

/**
 * The firm's headline figures for the fiscal year so far, each with its 12-month
 * trend. Client trust money is not part of any of them (it has its own card).
 */
export function KpiTiles({ today, LinkComponent }: KpiTilesProps) {
  const f = useFormat()
  const fy = useFiscalYear(today)
  const monthly = useMonthlyPerformance(TREND_MONTHS, today)
  const positions = useMonthlyPositions(TREND_MONTHS, today)
  const invoices = useInvoices()

  const months = monthly.data
  const ytd = months?.filter((m) => m.from >= fy.from) ?? []
  const total = (key: 'revenue' | 'expenses' | 'net') => fils(sumBy(ytd, (m) => m[key]))
  const thisMonth = months?.at(-1)
  const revenue = total('revenue')
  const net = total('net')
  const margin = revenue > 0 ? (net / revenue) * 100 : null
  const receivables = positions.data?.at(-1)?.receivables
  const overdue = invoices.data ? overdueSummary(invoices.data, today) : undefined
  const fiscalYear: DashboardTarget = { kind: 'income-statement', from: fy.from, to: today }
  const ytdHint = t('منذ بداية السنة المالية', 'Fiscal year to date')
  const trendLabel = (what: string) =>
    t(`${what} لكل شهر خلال آخر 12 شهرًا`, `${what} for each of the last 12 months`)

  return (
    <section
      aria-label={t('مؤشرات المكتب', 'Firm indicators')}
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <StatTile
        LinkComponent={LinkComponent}
        destination={fiscalYear}
        label={t('الإيرادات', 'Revenue')}
        hint={ytdHint}
        icon={TrendingUpIcon}
        loading={!months}
        value={f.money(revenue)}
        trend={
          months && (
            <Sparkline
              values={months.map((m) => toDirhams(m.revenue))}
              label={trendLabel(t('الإيرادات', 'Revenue'))}
              className="h-9 w-20 shrink-0 text-muted-foreground/60"
              dotClassName="bg-chart-1"
            />
          )
        }
        footer={
          thisMonth && (
            <>
              {t('هذا الشهر', 'This month')} <Money value={thisMonth.revenue} tone="none" />
            </>
          )
        }
      />
      <StatTile
        LinkComponent={LinkComponent}
        destination={fiscalYear}
        label={t('المصروفات', 'Expenses')}
        hint={ytdHint}
        icon={WalletIcon}
        loading={!months}
        value={f.money(total('expenses'))}
        trend={
          months && (
            <Sparkline
              values={months.map((m) => toDirhams(m.expenses))}
              label={trendLabel(t('المصروفات', 'Expenses'))}
              className="h-9 w-20 shrink-0 text-muted-foreground/60"
              dotClassName="bg-chart-2"
            />
          )
        }
        footer={
          thisMonth && (
            <>
              {t('هذا الشهر', 'This month')} <Money value={thisMonth.expenses} tone="none" />
            </>
          )
        }
      />
      <StatTile
        LinkComponent={LinkComponent}
        destination={fiscalYear}
        label={net < 0 ? t('صافي الخسارة', 'Net loss') : t('صافي الربح', 'Net profit')}
        hint={ytdHint}
        icon={PiggyBankIcon}
        loading={!months}
        value={<span className={cn(net < 0 && 'text-destructive')}>{f.money(net)}</span>}
        trend={
          months && (
            <Sparkline
              values={months.map((m) => toDirhams(m.net))}
              label={trendLabel(t('صافي الربح', 'Net profit'))}
              className="h-9 w-20 shrink-0 text-muted-foreground/60"
              dotClassName={net < 0 ? 'bg-destructive' : 'bg-success'}
            />
          )
        }
        footer={
          margin === null ? (
            t('لا إيرادات بعد هذه السنة', 'No revenue yet this year')
          ) : (
            <>
              {t('هامش الربح', 'Profit margin')}{' '}
              <span className="num font-medium text-foreground">{f.percent(margin, 1)}</span>
            </>
          )
        }
      />
      <StatTile
        LinkComponent={LinkComponent}
        destination={{ kind: 'aging' }}
        label={t('أتعاب مستحقة على الموكلين', 'Fees owed by clients')}
        hint={t('الرصيد اليوم', 'Balance today')}
        icon={ReceiptTextIcon}
        loading={receivables === undefined || !overdue}
        value={receivables !== undefined && f.money(receivables)}
        delta={
          receivables !== undefined && (
            <Delta
              change={relativeChange(receivables, positions.data?.at(-2)?.receivables)}
              upIsGood={false}
              context={t('عن نهاية الشهر الماضي', 'vs end of last month')}
            />
          )
        }
        footer={
          overdue &&
          receivables !== undefined &&
          (overdue.count > 0 ? (
            <div className="space-y-1.5">
              <Meter
                value={receivables > 0 ? (overdue.balance / receivables) * 100 : 0}
                label={t('نسبة المتأخر من المستحق', 'Overdue share of fees owed')}
                valueText={f.money(overdue.balance)}
                fillClassName="bg-destructive"
                trackClassName="bg-destructive/15"
              />
              <p className="flex items-start gap-1 text-destructive">
                <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>
                  {t('متأخرة:', 'Overdue:')} <Money value={overdue.balance} tone="none" /> ·{' '}
                  {f.count(overdue.count, INVOICE_FORMS)}
                </span>
              </p>
            </div>
          ) : (
            <p className="flex items-center gap-1">
              <CheckCircle2Icon className="size-3.5 text-success" aria-hidden />
              {t('لا توجد فواتير متأخرة', 'No overdue invoices')}
            </p>
          ))
        }
      />
    </section>
  )
}

interface StatTileProps {
  LinkComponent: DashboardLinkComponent
  destination: DashboardTarget
  label: string
  /** The period the value covers. */
  hint: string
  icon: LucideIcon
  loading: boolean
  value: ReactNode
  delta?: ReactNode
  trend?: ReactNode
  footer?: ReactNode
}

/** Stat tile: label, value (proportional figures), optional change and trend; the label links. */
function StatTile({
  LinkComponent,
  destination,
  label,
  hint,
  icon: Icon,
  loading,
  value,
  delta,
  trend,
  footer,
}: StatTileProps) {
  return (
    <div className="relative flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-xs transition-shadow has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring has-[a:hover]:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <LinkComponent
            destination={destination}
            className="text-sm font-medium after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
          >
            {label}
          </LinkComponent>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary dark:bg-primary/15">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="min-w-0 space-y-1.5">
        {loading ? (
          <Skeleton className="h-8 w-40" />
        ) : (
          <p className="text-2xl font-semibold tracking-tight whitespace-nowrap">{value}</p>
        )}
        {!loading && delta}
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 text-xs text-muted-foreground">
        <div className="min-w-0 flex-1">{loading ? <Skeleton className="h-4 w-32" /> : footer}</div>
        {!loading && trend}
      </div>
    </div>
  )
}
