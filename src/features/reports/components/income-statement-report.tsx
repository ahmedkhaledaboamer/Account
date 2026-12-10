import { PercentIcon, PiggyBankIcon, TrendingUpIcon, WalletIcon } from 'lucide-react'
import { Meter } from '@/components/charts'
import { ErrorState, Money } from '@/components/common'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { DateRangeBar } from '@/features/journal'
import { downloadCsv } from '@/lib/csv'
import { formatMoneyForInput } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useIncomeStatement } from '../hooks/use-reports'
import { effectiveRange, periodLabel, useFiscalYear } from '../hooks/use-report-period'
import type { ReportRange } from '../types'
import { ReportLayout } from './report-layout'
import { ReportStat, ReportStats } from './report-stats'
import { SectionBars } from './section-bars'
import { StatementTable } from './statement-table'
import { t } from '@/lib/i18n'

export interface IncomeStatementReportProps {
  range: ReportRange
  onChange: (next: ReportRange) => void
  onOpenAccount: (accountId: Id, range: ReportRange) => void
}

export function IncomeStatementReport({
  range,
  onChange,
  onOpenAccount,
}: IncomeStatementReportProps) {
  const f = useFormat()
  const period = effectiveRange(range, useFiscalYear())
  const query = useIncomeStatement(period)
  const is = query.data

  const exportCsv = () =>
    is &&
    downloadCsv(
      t(
        `قائمة-الدخل-${period.from ?? 'البداية'}-${period.to ?? 'اليوم'}`,
        `income-statement-${period.from ?? 'start'}-${period.to ?? 'today'}`,
      ),
      [t('القسم', 'Section'), t('الكود', 'Code'), t('الحساب', 'Account'), t('المبلغ', 'Amount')],
      [
        ...is.revenue.lines.map((l) => [
          t('الإيرادات', 'Revenue'),
          l.code ?? '',
          t(l.label),
          formatMoneyForInput(l.amount),
        ]),
        [
          t('الإيرادات', 'Revenue'),
          '',
          t('إجمالي الإيرادات', 'Total revenue'),
          formatMoneyForInput(is.revenue.total),
        ],
        ...is.expenses.lines.map((l) => [
          t('المصروفات', 'Expenses'),
          l.code ?? '',
          t(l.label),
          formatMoneyForInput(l.amount),
        ]),
        [
          t('المصروفات', 'Expenses'),
          '',
          t('إجمالي المصروفات', 'Total expenses'),
          formatMoneyForInput(is.expenses.total),
        ],
        ['', '', t('صافي الربح (الخسارة)', 'Net profit (loss)'), formatMoneyForInput(is.netIncome)],
      ],
    )

  const open = (id: Id) => onOpenAccount(id, period)

  return (
    <ReportLayout
      title={t('قائمة الدخل', 'Income statement')}
      period={periodLabel(period, f)}
      onExportCsv={exportCsv}
      filters={<DateRangeBar idPrefix="is" value={period} allowAll={false} onChange={onChange} />}
    >
      {query.isPending ? (
        <Skeleton className="h-96 w-full" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        is && (
          <div className={cn('space-y-4', query.isFetching && 'opacity-70')}>
            <ReportStats>
              <ReportStat
                label={t('الإيرادات', 'Revenue')}
                icon={TrendingUpIcon}
                value={<Money value={is.revenue.total} tone="none" />}
              />
              <ReportStat
                label={t('المصروفات', 'Expenses')}
                icon={WalletIcon}
                value={<Money value={is.expenses.total} tone="none" />}
                note={
                  is.revenue.total > 0 &&
                  t(
                    `${f.percent((is.expenses.total / is.revenue.total) * 100)} من الإيرادات`,
                    `${f.percent((is.expenses.total / is.revenue.total) * 100)} of revenue`,
                  )
                }
              />
              <ReportStat
                label={
                  is.netIncome < 0 ? t('صافي الخسارة', 'Net loss') : t('صافي الربح', 'Net profit')
                }
                icon={PiggyBankIcon}
                tone={is.netIncome < 0 ? 'destructive' : 'success'}
                value={<Money value={is.netIncome} tone="none" />}
              />
              <ReportStat
                label={t('هامش الربح', 'Profit margin')}
                icon={PercentIcon}
                value={
                  is.marginPercent === null ? (
                    '—'
                  ) : (
                    <span className={cn('num', is.marginPercent < 0 && 'text-destructive')}>
                      {f.percent(is.marginPercent, 1)}
                    </span>
                  )
                }
                note={t('صافي الربح ÷ الإيرادات', 'Net profit ÷ revenue')}
              >
                {is.marginPercent !== null && is.marginPercent >= 0 && (
                  <Meter
                    value={is.marginPercent}
                    label={t('هامش الربح', 'Profit margin')}
                    valueText={f.percent(is.marginPercent, 1)}
                    fillClassName="bg-success"
                    trackClassName="bg-success/15"
                  />
                )}
              </ReportStat>
            </ReportStats>
            <Card className="no-print">
              <CardContent className="grid gap-8 lg:grid-cols-2">
                <SectionBars
                  title={t('الإيرادات حسب الحساب', 'Revenue by account')}
                  lines={is.revenue.lines}
                  total={is.revenue.total}
                  barClassName="bg-chart-1"
                />
                <SectionBars
                  title={t('المصروفات حسب الحساب', 'Expenses by account')}
                  lines={is.expenses.lines}
                  total={is.expenses.total}
                  barClassName="bg-chart-2"
                />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-6">
                <StatementTable
                  caption={t('الإيرادات', 'Revenue')}
                  lines={is.revenue.lines}
                  total={{
                    label: t('إجمالي الإيرادات', 'Total revenue'),
                    amount: is.revenue.total,
                  }}
                  onOpenAccount={open}
                />
                <StatementTable
                  caption={t('المصروفات', 'Expenses')}
                  lines={is.expenses.lines}
                  total={{
                    label: t('إجمالي المصروفات', 'Total expenses'),
                    amount: is.expenses.total,
                  }}
                  onOpenAccount={open}
                />
                <div className="flex items-center justify-between rounded-md border-2 border-foreground/80 px-3 py-3 text-base font-bold">
                  <span>
                    {is.netIncome >= 0
                      ? t('صافي الربح', 'Net profit')
                      : t('صافي الخسارة', 'Net loss')}
                  </span>
                  <Money value={is.netIncome} currency={false} accounting tone="signed" />
                </div>
              </CardContent>
            </Card>
          </div>
        )
      )}
    </ReportLayout>
  )
}
