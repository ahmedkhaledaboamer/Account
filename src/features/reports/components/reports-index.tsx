import type { ReactNode } from 'react'
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  HourglassIcon,
  LandmarkIcon,
  ReceiptTextIcon,
  ScaleIcon,
  ShieldCheckIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react'
import { BarList, SegmentedBar, Sparkline } from '@/components/charts'
import { PageHeader } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { AGING_BUCKETS } from '@/domain/accounting'
import { useTrialBalance } from '@/features/journal'
import { todayISO } from '@/lib/dates'
import { L, plural, t, type LocalizedText } from '@/lib/i18n'
import { fils, sumBy, toDirhams } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import { useFiscalYear } from '../hooks/use-report-period'
import {
  useAgingReport,
  useBalanceSheet,
  useIncomeStatement,
  useMonthlyPositions,
  useTrustReport,
} from '../hooks/use-reports'
import { AGING_LABELS, type ReportKey } from '../types'

interface ReportInfo {
  title: LocalizedText
  description: LocalizedText
  icon: LucideIcon
  trust?: boolean
}

const REPORTS: Record<ReportKey, ReportInfo> = {
  'trial-balance': {
    title: L('ميزان المراجعة', 'Trial balance'),
    description: L(
      'أرصدة كل الحسابات أول المدة وحركتها وآخرها — للتأكد من توازن الدفاتر.',
      'Opening balances, movements and closing balances for every account — to check that the books balance.',
    ),
    icon: ScaleIcon,
  },
  'income-statement': {
    title: L('قائمة الدخل', 'Income statement'),
    description: L(
      'الإيرادات والمصروفات وصافي الربح خلال فترة.',
      'Revenue, expenses and net profit over a period.',
    ),
    icon: TrendingUpIcon,
  },
  'balance-sheet': {
    title: L('المركز المالي', 'Balance sheet'),
    description: L(
      'الأصول والالتزامات وحقوق الملكية في تاريخ معين، مع أموال الموكلين منفصلة.',
      'Assets, liabilities and equity on a given date, with client money shown separately.',
    ),
    icon: LandmarkIcon,
  },
  'client-statement': {
    title: L('كشف حساب عميل', 'Client statement'),
    description: L(
      'حركة الأتعاب أو الأمانات لموكل مع الرصيد الجاري.',
      "A client's fee or trust movements with a running balance.",
    ),
    icon: ReceiptTextIcon,
  },
  aging: {
    title: L('أعمار الديون', 'Receivables aging'),
    description: L(
      'المستحق على الموكلين مقسمًا حسب مدة التأخير.',
      'What clients owe, grouped by how overdue it is.',
    ),
    icon: HourglassIcon,
  },
  trust: {
    title: L('تقرير الأمانات', 'Trust report'),
    description: L(
      'أرصدة وحركة أمانات كل موكل، والمطابقة مع بنك الأمانات.',
      "Each client's trust balance and movements, reconciled with the trust bank account.",
    ),
    icon: ShieldCheckIcon,
    trust: true,
  },
}

const GROUPS: { id: string; title: LocalizedText; keys: ReportKey[] }[] = [
  {
    id: 'statements',
    title: L('القوائم المالية', 'Financial statements'),
    keys: ['income-statement', 'balance-sheet', 'trial-balance'],
  },
  {
    id: 'clients',
    title: L('الموكلون والأمانات', 'Clients & trust'),
    keys: ['aging', 'trust', 'client-statement'],
  },
]

const AGING_FILL = ['bg-aging-1', 'bg-aging-2', 'bg-aging-3', 'bg-aging-4', 'bg-aging-5']
const CLIENT_FORMS = plural(
  { one: 'موكل واحد', two: 'موكلان', few: 'موكلين', many: 'موكلًا' },
  { one: 'client', other: 'clients' },
)

interface ReportsIndexProps {
  /** Renders the router link for a report card (keeps this feature router-agnostic). */
  renderLink: (key: ReportKey, className: string, children: ReactNode) => ReactNode
}

export function ReportsIndex({ renderLink }: ReportsIndexProps) {
  return (
    <>
      <PageHeader
        title={t('التقارير', 'Reports')}
        description={t(
          'كل التقارير قابلة للفلترة بالتاريخ والتصدير CSV والطباعة.',
          'Every report can be filtered by date, exported to CSV and printed.',
        )}
      />
      <div className="space-y-8">
        {GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`reports-${group.id}`} className="space-y-3">
            <h2
              id={`reports-${group.id}`}
              className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
            >
              {t(group.title)}
            </h2>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {group.keys.map((key) => (
                <li key={key}>
                  <ReportCard reportKey={key} renderLink={renderLink} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}

function ReportCard({
  reportKey,
  renderLink,
}: {
  reportKey: ReportKey
  renderLink: ReportsIndexProps['renderLink']
}) {
  const r = REPORTS[reportKey]
  return renderLink(
    reportKey,
    cn(
      'group flex h-full flex-col rounded-xl border bg-card p-5 shadow-xs transition-[box-shadow,border-color,translate] hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0',
      r.trust ? 'border-trust/35 hover:border-trust/60' : 'hover:border-primary/30',
    ),
    <>
      <span className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
            r.trust && 'bg-trust/12 text-trust',
          )}
        >
          <r.icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 space-y-1">
          <span className={cn('block font-semibold', r.trust && 'text-trust')}>{t(r.title)}</span>
          <span className="block text-sm text-muted-foreground">{t(r.description)}</span>
        </span>
        <ArrowRightIcon
          aria-hidden
          className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
        />
      </span>
      <span className="mt-5 flex flex-1 flex-col justify-end border-t pt-4">
        <Headline reportKey={reportKey} />
      </span>
    </>,
  )
}

/** Live figure for a report card (the same query the report opens with). */
function Headline({ reportKey }: { reportKey: ReportKey }) {
  switch (reportKey) {
    case 'trial-balance':
      return <TrialBalanceHeadline />
    case 'income-statement':
      return <IncomeHeadline />
    case 'balance-sheet':
      return <BalanceSheetHeadline />
    case 'client-statement':
      return <ClientsHeadline />
    case 'aging':
      return <AgingHeadline />
    case 'trust':
      return <TrustHeadline />
  }
}

function Figure({
  label,
  value,
  className,
  children,
}: {
  label: string
  value: ReactNode
  className?: string
  children?: ReactNode
}) {
  return (
    <span className="block space-y-2">
      <span className="block space-y-0.5">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className={cn('block text-lg font-semibold tracking-tight', className)}>{value}</span>
      </span>
      {children}
    </span>
  )
}

function HeadlineSkeleton() {
  return (
    <span className="block space-y-1.5" aria-hidden>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-6 w-36" />
    </span>
  )
}

function TrialBalanceHeadline() {
  const f = useFormat()
  const tb = useTrialBalance(useFiscalYear()).data
  if (!tb) return <HeadlineSkeleton />
  return (
    <Figure
      label={t('حركة السنة المالية (مدين = دائن)', 'Fiscal year movement (debits = credits)')}
      value={f.money(tb.totals.period.debit)}
    >
      <span
        className={cn(
          'inline-flex items-center gap-1 text-xs font-medium',
          tb.isBalanced ? 'text-success' : 'text-destructive',
        )}
      >
        {tb.isBalanced ? (
          <CheckCircle2Icon className="size-3.5" aria-hidden />
        ) : (
          <TriangleAlertIcon className="size-3.5" aria-hidden />
        )}
        {tb.isBalanced
          ? t('الدفاتر متوازنة', 'The books balance')
          : t('غير متوازن', 'Not balanced')}
      </span>
    </Figure>
  )
}

function IncomeHeadline() {
  const f = useFormat()
  const is = useIncomeStatement(useFiscalYear()).data
  if (!is) return <HeadlineSkeleton />
  return (
    <Figure
      label={
        is.netIncome < 0
          ? t('صافي الخسارة هذه السنة', 'Net loss this year')
          : t('صافي الربح هذه السنة', 'Net profit this year')
      }
      value={f.money(is.netIncome)}
      className={is.netIncome < 0 ? 'text-destructive' : 'text-success'}
    >
      <BarList
        label={t('الإيرادات والمصروفات هذه السنة', 'Revenue and expenses this year')}
        className="space-y-2"
        items={[
          {
            key: 'revenue',
            label: (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span aria-hidden className="size-2 rounded-[2px] bg-chart-1" />
                {t('الإيرادات', 'Revenue')}
              </span>
            ),
            value: toDirhams(is.revenue.total),
            figure: <span className="num text-xs">{f.money(is.revenue.total)}</span>,
          },
          {
            key: 'expenses',
            label: (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span aria-hidden className="size-2 rounded-[2px] bg-chart-2" />
                {t('المصروفات', 'Expenses')}
              </span>
            ),
            value: toDirhams(is.expenses.total),
            figure: <span className="num text-xs">{f.money(is.expenses.total)}</span>,
            barClassName: 'bg-chart-2',
          },
        ]}
        barClassName="bg-chart-1"
      />
    </Figure>
  )
}

function BalanceSheetHeadline() {
  const f = useFormat()
  const bs = useBalanceSheet(todayISO()).data
  if (!bs) return <HeadlineSkeleton />
  return (
    <Figure label={t('أصول المكتب اليوم', 'Firm assets today')} value={f.money(bs.assets.total)}>
      <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          {t('الالتزامات', 'Liabilities')}{' '}
          <span className="num font-medium text-foreground">{f.money(bs.liabilities.total)}</span>
        </span>
        <span>
          {t('حقوق الملكية', 'Equity')}{' '}
          <span className="num font-medium text-foreground">{f.money(bs.equity.total)}</span>
        </span>
      </span>
    </Figure>
  )
}

function ClientsHeadline() {
  const f = useFormat()
  const today = todayISO()
  const aging = useAgingReport(today).data
  const trust = useTrustReport(useFiscalYear(today)).data
  if (!aging || !trust) return <HeadlineSkeleton />
  const owing = aging.rows.filter((r) => r.balance > 0).length
  const holding = trust.rows.filter((r) => r.closing > 0).length
  return (
    <Figure
      label={t('موكلون عليهم أتعاب', 'Clients owing fees')}
      value={<span className="num">{f.integer(owing)}</span>}
    >
      <span className="block text-xs text-muted-foreground">
        {t('ولديهم أمانات:', 'Holding trust money:')} {f.count(holding, CLIENT_FORMS)}
      </span>
    </Figure>
  )
}

function AgingHeadline() {
  const f = useFormat()
  const aging = useAgingReport(todayISO()).data
  if (!aging) return <HeadlineSkeleton />
  const totals = aging.totals
  const owed = fils(sumBy(AGING_BUCKETS, (b) => totals[b]))
  const overdue = fils(owed - totals.current)
  return (
    <Figure
      label={t('متأخر السداد', 'Overdue')}
      value={f.money(overdue)}
      className={overdue > 0 ? 'text-destructive' : undefined}
    >
      <SegmentedBar
        label={AGING_BUCKETS.map((b) => `${t(AGING_LABELS[b])}: ${f.money(totals[b])}`).join(
          t('، ', ', '),
        )}
        segments={AGING_BUCKETS.map((b, i) => ({
          key: b,
          value: totals[b],
          className: AGING_FILL[i] ?? 'bg-aging-5',
          label: `${t(AGING_LABELS[b])}: ${f.money(totals[b])}`,
        }))}
      />
      <span className="block text-xs text-muted-foreground">
        {t('من إجمالي مستحق', 'Of a total owed of')} <span className="num">{f.money(owed)}</span>
      </span>
    </Figure>
  )
}

function TrustHeadline() {
  const f = useFormat()
  const today = todayISO()
  const trust = useTrustReport(useFiscalYear(today)).data
  const positions = useMonthlyPositions(12, today).data
  if (!trust) return <HeadlineSkeleton />
  const { reconciled, liability } = trust.reconciliation
  return (
    <span className="flex items-end justify-between gap-4">
      <Figure
        label={t('الأمانات المحتفظ بها', 'Held in trust')}
        value={f.money(liability)}
        className="text-trust"
      >
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs font-medium',
            reconciled ? 'text-success' : 'text-destructive',
          )}
        >
          {reconciled ? (
            <CheckCircle2Icon className="size-3.5" aria-hidden />
          ) : (
            <TriangleAlertIcon className="size-3.5" aria-hidden />
          )}
          {reconciled
            ? t('مطابقة لبنك الأمانات', 'Matches the trust bank')
            : t('فرق في المطابقة', 'Reconciliation difference')}
        </span>
      </Figure>
      {positions && (
        <Sparkline
          values={positions.map((p) => toDirhams(p.trust))}
          label={t(
            'رصيد الأمانات في نهاية كل شهر خلال آخر 12 شهرًا',
            'Trust balance at the end of each of the last 12 months',
          )}
          className="h-10 w-24 shrink-0 text-trust"
        />
      )}
    </span>
  )
}
