import { useMemo } from 'react'
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  HistoryIcon,
  ShieldCheckIcon,
} from 'lucide-react'
import { BarList } from '@/components/charts'
import { EmptyState, ErrorState, Money } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import { Card, CardContent } from '@/components/ui/card'
import { useClientsIndex } from '@/features/clients'
import { DateRangeBar } from '@/features/journal'
import { downloadCsv } from '@/lib/csv'
import { formatMoneyForInput, toDirhams, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import type { Id } from '@/types'
import { useTrustReport } from '../hooks/use-reports'
import { effectiveRange, periodLabel, useFiscalYear } from '../hooks/use-report-period'
import type { ReportRange, TrustReportRow } from '../types'
import { BalancedBadge, ReportLayout } from './report-layout'
import { ReportStat, ReportStats } from './report-stats'
import { plural, t } from '@/lib/i18n'

const CLIENT_FORMS = plural(
  { one: 'موكل واحد', two: 'موكلان', few: 'موكلين', many: 'موكلًا' },
  { one: 'client', other: 'clients' },
)

export interface TrustReportViewProps {
  range: ReportRange
  onChange: (next: ReportRange) => void
  onOpenClient: (clientId: Id) => void
}

type Row = TrustReportRow & { clientName: string }
const col = createDataTableColumnHelper<Row>()

export function TrustReportView({ range, onChange, onOpenClient }: TrustReportViewProps) {
  const f = useFormat()
  const period = effectiveRange(range, useFiscalYear())
  const query = useTrustReport(period)
  const { nameOf } = useClientsIndex()
  const report = query.data
  const rows = useMemo(
    () => report?.rows.map((r) => ({ ...r, clientName: nameOf(r.clientId) })),
    [report, nameOf],
  )
  const holders = (rows ?? []).filter((r) => r.closing > 0).sort((a, b) => b.closing - a.closing)

  const columns = useMemo(() => {
    const money = (key: 'opening' | 'increase' | 'decrease' | 'closing', header: string) => {
      const tone = key === 'closing' ? 'trust' : 'auto'
      return col.accessor(key, {
        header,
        meta: { label: header, type: 'money', searchable: false },
        cell: (info) => <Money value={info.getValue()} currency={false} tone={tone} />,
        footer: () => report && <Money value={report.totals[key]} currency={false} tone={tone} />,
      })
    }
    return col.columns([
      col.accessor('clientName', {
        header: t('الموكل', 'Client'),
        meta: { label: t('الموكل', 'Client') },
        footer: () => t('الإجمالي', 'Total'),
      }),
      money('opening', t('رصيد أول المدة', 'Opening balance')),
      money('increase', t('مودَع', 'Deposited')),
      money('decrease', t('مصروف / مردود', 'Spent / refunded')),
      money('closing', t('رصيد آخر المدة', 'Closing balance')),
    ])
  }, [report])

  const exportCsv = () =>
    report &&
    downloadCsv(
      t(
        `تقرير-الأمانات-${period.from ?? 'البداية'}-${period.to ?? 'اليوم'}`,
        `trust-report-${period.from ?? 'start'}-${period.to ?? 'today'}`,
      ),
      [
        t('الموكل', 'Client'),
        t('رصيد أول المدة', 'Opening balance'),
        t('مودع', 'Deposited'),
        t('مصروف / مردود', 'Spent / refunded'),
        t('رصيد آخر المدة', 'Closing balance'),
      ],
      [
        ...(rows ?? []).map((r) => [
          r.clientName,
          formatMoneyForInput(r.opening),
          formatMoneyForInput(r.increase),
          formatMoneyForInput(r.decrease),
          formatMoneyForInput(r.closing),
        ]),
        [
          t('الإجمالي', 'Total'),
          formatMoneyForInput(report.totals.opening),
          formatMoneyForInput(report.totals.increase),
          formatMoneyForInput(report.totals.decrease),
          formatMoneyForInput(report.totals.closing),
        ],
      ],
    )

  return (
    <ReportLayout
      title={t('تقرير أمانات الموكلين', 'Client trust report')}
      period={periodLabel(period, f)}
      status={
        report && (
          <BalancedBadge
            ok={report.reconciliation.reconciled}
            okLabel={t('الأمانات متطابقة', 'Trust reconciled')}
            badLabel={t('فرق في الأمانات', 'Trust difference')}
          />
        )
      }
      onExportCsv={exportCsv}
      filters={
        <DateRangeBar idPrefix="trust" value={period} allowAll={false} onChange={onChange} />
      }
    >
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <div className="space-y-4">
          {report && (
            <ReportStats>
              <ReportStat
                label={t('الأمانات المحتفظ بها', 'Held in trust')}
                icon={ShieldCheckIcon}
                tone="trust"
                value={<Money value={report.totals.closing} tone="none" />}
                note={
                  holders.length > 0
                    ? f.count(holders.length, CLIENT_FORMS)
                    : t('لا توجد أرصدة', 'No balances')
                }
              />
              <ReportStat
                label={t('رصيد أول المدة', 'Opening balance')}
                icon={HistoryIcon}
                value={<Money value={report.totals.opening} tone="none" />}
              />
              <ReportStat
                label={t('مودَع خلال الفترة', 'Deposited in period')}
                icon={ArrowDownToLineIcon}
                value={<Money value={report.totals.increase} tone="none" />}
              />
              <ReportStat
                label={t('مصروف / مردود', 'Spent / refunded')}
                icon={ArrowUpFromLineIcon}
                value={<Money value={report.totals.decrease} tone="none" />}
              />
            </ReportStats>
          )}
          {report && (
            <div className="grid gap-4 lg:grid-cols-[3fr_2fr] print:block">
              <Card className="border-trust/40 bg-trust/5 print:bg-transparent">
                <CardContent>
                  <p className="mb-3 flex items-center gap-2 text-sm font-medium text-trust">
                    <ShieldCheckIcon className="size-4" />
                    {t('المطابقة الثلاثية في', 'Three-way reconciliation on')}{' '}
                    {f.date(report.asOf, 'long')}
                  </p>
                  <dl className="grid gap-3 sm:grid-cols-3">
                    <Recon
                      label={t('رصيد بنك الأمانات', 'Trust bank balance')}
                      value={report.reconciliation.bank}
                    />
                    <Recon
                      label={t('حساب أمانات الغير', 'Trust liability account')}
                      value={report.reconciliation.liability}
                    />
                    <Recon
                      label={t('مجموع أرصدة الموكلين', 'Sum of client balances')}
                      value={report.reconciliation.clients}
                    />
                  </dl>
                </CardContent>
              </Card>
              <Card className="no-print">
                <CardContent className="space-y-4">
                  <h2 className="text-sm font-semibold">
                    {t('أكبر أرصدة الأمانات', 'Largest trust balances')}
                  </h2>
                  {holders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {t('لا توجد أرصدة.', 'No balances.')}
                    </p>
                  ) : (
                    <BarList
                      label={t('أكبر أرصدة أمانات الموكلين', 'Largest client trust balances')}
                      barClassName="bg-trust"
                      items={holders.slice(0, 5).map((r) => ({
                        key: r.clientId,
                        label: r.clientName,
                        value: toDirhams(r.closing),
                        figure: <span className="num">{f.money(r.closing)}</span>,
                      }))}
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          )}
          <DataTable
            caption={t('حركة أمانات الموكلين', 'Client trust movements')}
            columns={columns}
            data={rows}
            isLoading={query.isPending}
            getRowId={(r) => r.clientId}
            defaultPageSize={1000}
            hidePagination
            searchPlaceholder={t('ابحث باسم الموكل…', 'Search client name…')}
            onRowClick={(r) => onOpenClient(r.clientId)}
            emptyState={
              <EmptyState
                icon={ShieldCheckIcon}
                title={t('لا توجد أمانات في هذه الفترة', 'No trust money in this period')}
                description={t(
                  'لم تُسجل إيداعات أو مصروفات أمانات للموكلين.',
                  'No client trust deposits or payments were recorded.',
                )}
                className="border-0"
              />
            }
          />
        </div>
      )}
    </ReportLayout>
  )
}

function Recon({ label, value }: { label: string; value: Fils }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>
        <Money value={value} tone="trust" className="text-lg font-semibold" />
      </dd>
    </div>
  )
}
