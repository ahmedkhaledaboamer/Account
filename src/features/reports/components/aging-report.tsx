import { useMemo } from 'react'
import { HourglassIcon } from 'lucide-react'
import { EmptyState, ErrorState, Money } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import { Card, CardContent } from '@/components/ui/card'
import { SegmentedBar } from '@/components/charts'
import { AGING_BUCKETS, type AgingReport, type AgingRow } from '@/domain/accounting'
import { useClientsIndex } from '@/features/clients'
import { downloadCsv } from '@/lib/csv'
import { todayISO } from '@/lib/dates'
import { fils, formatMoneyForInput, sumBy } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate, Id } from '@/types'
import { useAgingReport } from '../hooks/use-reports'
import { AGING_LABELS, type AgingBucket } from '../types'
import { AsOfBar } from './as-of-bar'
import { ReportLayout } from './report-layout'
import { t } from '@/lib/i18n'

export interface AgingReportViewProps {
  asOf?: ISODate
  onChange: (asOf: ISODate) => void
  onOpenClient: (clientId: Id) => void
}

type Row = AgingRow & { clientName: string }
const col = createDataTableColumnHelper<Row>()

/** Older buckets get warmer accents (text only — the numbers stay legible). */
const BUCKET_TONE: Record<AgingBucket, string> = {
  current: '',
  d1_30: '',
  d31_60: 'text-warning-foreground dark:text-warning',
  d61_90: 'text-destructive',
  d90_plus: 'text-destructive font-semibold',
}

export function AgingReportView({ asOf: asOfParam, onChange, onOpenClient }: AgingReportViewProps) {
  const f = useFormat()
  const asOf = asOfParam ?? todayISO()
  const query = useAgingReport(asOf)
  const { nameOf } = useClientsIndex()
  const report = query.data
  const rows = useMemo(
    () => report?.rows.map((r) => ({ ...r, clientName: nameOf(r.clientId) })),
    [report, nameOf],
  )

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('clientName', {
          header: t('الموكل', 'Client'),
          meta: { label: t('الموكل', 'Client') },
          footer: () => t('الإجمالي', 'Total'),
        }),
        ...AGING_BUCKETS.map((b) =>
          col.accessor((r) => r.buckets[b], {
            id: b,
            header: t(AGING_LABELS[b]),
            meta: { label: AGING_LABELS[b], type: 'money', searchable: false },
            cell: (info) =>
              info.getValue() ? (
                <Money value={info.getValue()} currency={false} className={BUCKET_TONE[b]} />
              ) : (
                ''
              ),
            footer: () => report && <Money value={report.totals[b]} currency={false} />,
          }),
        ),
        col.accessor('unapplied', {
          header: t('دفعات مقدمة', 'Advance payments'),
          meta: { label: t('دفعات مقدمة', 'Advance payments'), type: 'money', searchable: false },
          cell: (info) =>
            info.getValue() ? <Money value={info.getValue()} currency={false} /> : '',
          footer: () => report && <Money value={report.totals.unapplied} currency={false} />,
        }),
        col.accessor('balance', {
          header: t('الرصيد', 'Balance'),
          meta: { label: t('الرصيد', 'Balance'), type: 'money', searchable: false },
          cell: (info) => (
            <Money value={info.getValue()} currency={false} className="font-semibold" />
          ),
          footer: () => report && <Money value={report.totals.balance} currency={false} />,
        }),
      ]),
    [report],
  )

  const exportCsv = () =>
    report &&
    downloadCsv(
      t(`أعمار-الديون-${asOf}`, `receivables-aging-${asOf}`),
      [
        t('الموكل', 'Client'),
        ...AGING_BUCKETS.map((b) => t(AGING_LABELS[b])),
        t('دفعات مقدمة', 'Advance payments'),
        t('الرصيد', 'Balance'),
      ],
      [
        ...(rows ?? []).map((r) => [
          r.clientName,
          ...AGING_BUCKETS.map((b) => formatMoneyForInput(r.buckets[b])),
          formatMoneyForInput(r.unapplied),
          formatMoneyForInput(r.balance),
        ]),
        [
          t('الإجمالي', 'Total'),
          ...AGING_BUCKETS.map((b) => formatMoneyForInput(report.totals[b])),
          formatMoneyForInput(report.totals.unapplied),
          formatMoneyForInput(report.totals.balance),
        ],
      ],
    )

  return (
    <ReportLayout
      title={t('أعمار الديون', 'Receivables aging')}
      period={t(`كما في ${f.date(asOf, 'long')}`, `As of ${f.date(asOf, 'long')}`)}
      onExportCsv={exportCsv}
      filters={<AsOfBar id="aging-asof" value={asOf} onChange={onChange} />}
    >
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <div className="space-y-4">
          {report && <AgingSummary totals={report.totals} />}
          <DataTable
            caption={t('أعمار ديون الموكلين', 'Client receivables aging')}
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
                icon={HourglassIcon}
                title={t('لا توجد ذمم مستحقة', 'No receivables outstanding')}
                description={t(
                  'لا يوجد على أي موكل أتعاب غير مسددة في هذا التاريخ.',
                  'No client has unpaid fees as of this date.',
                )}
                className="border-0"
              />
            }
          />
          <p className="text-xs text-muted-foreground">
            {t(
              'يُحسب العمر من تاريخ استحقاق الفاتورة (أو تاريخ القيد للرسوم المحمّلة على الموكل)، وتُخصم الدفعات من أقدم المستحقات أولًا.',
              'Age is counted from the invoice due date (or the entry date for fees charged to the client), and payments are applied to the oldest amounts first.',
            )}
          </p>
        </div>
      )}
    </ReportLayout>
  )
}

/** Ordered buckets on one light→dark ramp: the older the debt, the stronger the colour. */
const BUCKET_FILL: Record<AgingBucket, string> = {
  current: 'bg-aging-1',
  d1_30: 'bg-aging-2',
  d31_60: 'bg-aging-3',
  d61_90: 'bg-aging-4',
  d90_plus: 'bg-aging-5',
}

/** Headline split of what clients owe: total, overdue share, and each bucket's part. */
function AgingSummary({ totals }: { totals: AgingReport['totals'] }) {
  const f = useFormat()
  const owed = fils(sumBy(AGING_BUCKETS, (b) => totals[b]))
  const overdue = fils(owed - totals.current)
  const share = (amount: number) => (owed > 0 ? f.percent((amount / owed) * 100) : '—')

  return (
    <Card className="no-print">
      <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{t('إجمالي المستحق', 'Total owed')}</p>
            <p className="text-2xl font-semibold tracking-tight">{f.money(owed)}</p>
            {totals.unapplied > 0 && (
              <p className="text-xs text-muted-foreground">
                {t('ناقص دفعات مقدمة', 'Less advance payments')}{' '}
                <span className="num">{f.money(totals.unapplied)}</span>
              </p>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{t('متأخر السداد', 'Overdue')}</p>
            <p
              className={cn(
                'text-2xl font-semibold tracking-tight',
                overdue > 0 && 'text-destructive',
              )}
            >
              {f.money(overdue)}
            </p>
            <p className="text-xs text-muted-foreground">
              {t(`${share(overdue)} من المستحق`, `${share(overdue)} of the total`)}
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <SegmentedBar
            className="h-3"
            label={AGING_BUCKETS.map(
              (b) => `${t(AGING_LABELS[b])}: ${f.money(totals[b])} (${share(totals[b])})`,
            ).join(t('، ', ', '))}
            segments={AGING_BUCKETS.map((b) => ({
              key: b,
              value: totals[b],
              className: BUCKET_FILL[b],
              label: `${t(AGING_LABELS[b])}: ${f.money(totals[b])}`,
            }))}
          />
          <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
            {AGING_BUCKETS.map((b) => (
              <li key={b} className="flex items-start gap-2.5">
                <span
                  aria-hidden
                  className={cn('mt-1 size-2.5 shrink-0 rounded-[3px]', BUCKET_FILL[b])}
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs text-muted-foreground">{t(AGING_LABELS[b])}</p>
                  <p className="text-sm font-semibold">
                    <span className="num">{f.money(totals[b])}</span>{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      {share(totals[b])}
                    </span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
