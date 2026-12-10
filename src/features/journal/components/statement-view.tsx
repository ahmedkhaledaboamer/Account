import { useMemo, useState } from 'react'
import { DownloadIcon, PrinterIcon } from 'lucide-react'
import { DateText, ErrorState, Money } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { StatementRow } from '@/domain/accounting'
import { downloadCsv } from '@/lib/csv'
import { fils, formatMoneyForInput, type Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useStatement } from '../hooks/use-journal'
import { ENTRY_SOURCE_LABELS, type DateRangeFilter, type StatementKind } from '../types'
import { DateRangeBar } from './date-range-bar'
import { L, t } from '@/lib/i18n'

export interface StatementViewProps {
  kind: StatementKind
  clientId?: Id
  caseId?: Id
  /** Used for the CSV file name and the print heading. */
  title: string
  onOpenEntry: (entryId: Id) => void
  /** Optional resolver to show the case on each row (client statements). */
  caseLabel?: (caseId: Id) => string
  actions?: React.ReactNode
}

type Row = StatementRow & { isOpening?: boolean }
const col = createDataTableColumnHelper<Row>()

const COPY = {
  receivable: {
    debit: L('مدين (فواتير)', 'Debit (invoices)'),
    credit: L('دائن (سداد)', 'Credit (payments)'),
    balance: L('الرصيد المستحق', 'Balance due'),
    closing: L('المستحق على الموكل', 'Owed by the client'),
  },
  trust: {
    debit: L('مسحوب / مصروف', 'Withdrawn / spent'),
    credit: L('مودَع', 'Deposited'),
    balance: L('رصيد الأمانة', 'Trust balance'),
    closing: L('رصيد الأمانة المتاح', 'Available trust balance'),
  },
} as const

/**
 * Client receivables statement (كشف حساب) or trust ledger (سجل الأمانات),
 * for a client or a single case, with date range, running balance, CSV and print.
 */
export function StatementView({
  kind,
  clientId,
  caseId,
  title,
  onOpenEntry,
  caseLabel,
  actions,
}: StatementViewProps) {
  const [range, setRange] = useState<DateRangeFilter>({})
  const query = useStatement({
    kind,
    ...(clientId ? { clientId } : {}),
    ...(caseId ? { caseId } : {}),
    range,
  })
  const copy = COPY[kind]
  const tone = kind === 'trust' ? 'trust' : 'auto'

  const rows = useMemo<Row[]>(() => {
    const s = query.data
    if (!s) return []
    const opening: Row = {
      entryId: '',
      lineId: '__opening__',
      entryNumber: null,
      date: range.from ?? '',
      memo: t('رصيد أول المدة', 'Opening balance'),
      accountId: '',
      source: { type: 'opening' },
      debit: fils(0),
      credit: fils(0),
      balance: s.opening,
      isOpening: true,
    }
    return range.from ? [opening, ...s.rows] : s.rows
  }, [query.data, range.from])

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('date', {
          header: t('التاريخ', 'Date'),
          enableSorting: false,
          meta: { type: 'date' },
          cell: (info) =>
            info.row.original.isOpening || !info.getValue() ? (
              ''
            ) : (
              <DateText value={info.getValue()} />
            ),
        }),
        col.accessor((r) => r.entryNumber ?? '', {
          id: 'entry',
          header: t('رقم القيد', 'Entry no.'),
          enableSorting: false,
          cell: (info) => <span className="num font-mono text-xs">{info.getValue()}</span>,
        }),
        col.accessor((r) => r.lineMemo ?? r.memo, {
          id: 'memo',
          header: t('البيان', 'Description'),
          enableSorting: false,
          cell: ({ row, getValue }) => (
            <div className={cn('min-w-0', row.original.isOpening && 'font-medium')}>
              <p>{getValue()}</p>
              {!row.original.isOpening && (
                <p className="text-xs text-muted-foreground">
                  {t(ENTRY_SOURCE_LABELS[row.original.source.type])}
                  {row.original.source.number && ` ${row.original.source.number}`}
                  {!caseId &&
                    caseLabel &&
                    row.original.caseId &&
                    ` · ${caseLabel(row.original.caseId)}`}
                </p>
              )}
            </div>
          ),
        }),
        col.accessor('debit', {
          header: t(copy.debit),
          enableSorting: false,
          meta: { type: 'money' },
          cell: (info) => (info.getValue() ? <Money value={info.getValue()} tone="none" /> : ''),
          footer: () => (query.data ? <Money value={query.data.totals.debit} tone="none" /> : null),
        }),
        col.accessor('credit', {
          header: t(copy.credit),
          enableSorting: false,
          meta: { type: 'money' },
          cell: (info) => (info.getValue() ? <Money value={info.getValue()} tone="none" /> : ''),
          footer: () =>
            query.data ? <Money value={query.data.totals.credit} tone="none" /> : null,
        }),
        col.accessor('balance', {
          header: t(copy.balance),
          enableSorting: false,
          meta: { type: 'money' },
          cell: (info) => <Money value={info.getValue()} tone={tone} className="font-medium" />,
          footer: () => (query.data ? <Money value={query.data.closing} tone={tone} /> : null),
        }),
      ]),
    [caseId, caseLabel, copy, query.data, tone],
  )

  function exportCsv() {
    downloadCsv(
      `${kind === 'trust' ? 'trust' : 'statement'}-${title}-${range.from ?? 'start'}-${range.to ?? 'end'}.csv`,
      [
        t('التاريخ', 'Date'),
        t('رقم القيد', 'Entry no.'),
        t('البيان', 'Description'),
        t(copy.debit),
        t(copy.credit),
        t(copy.balance),
      ],
      rows.map((r) => [
        r.isOpening ? '' : r.date,
        r.entryNumber ?? '',
        r.lineMemo ?? r.memo,
        r.debit ? formatMoneyForInput(r.debit) : '',
        r.credit ? formatMoneyForInput(r.credit) : '',
        formatMoneyForInput(r.balance),
      ]),
    )
  }

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <DateRangeBar value={range} onChange={setRange} idPrefix={`st-${kind}`} />
        <div className="no-print flex flex-wrap gap-2">
          {actions}
          <Button variant="outline" size="sm" disabled={!query.data} onClick={exportCsv}>
            <DownloadIcon />
            CSV
          </Button>
          <Button variant="outline" size="sm" disabled={!query.data} onClick={() => window.print()}>
            <PrinterIcon />
            {t('طباعة', 'Print')}
          </Button>
        </div>
      </div>

      <h2 className="hidden text-lg font-semibold print:block">
        {kind === 'trust' ? t('سجل أمانات', 'Trust ledger') : t('كشف حساب', 'Statement of account')}{' '}
        — {title}
      </h2>

      <div className="grid gap-3 sm:grid-cols-4">
        <Figure
          label={t('رصيد أول المدة', 'Opening balance')}
          value={query.data?.opening}
          tone={tone}
        />
        <Figure label={t(copy.credit)} value={query.data?.totals.credit} />
        <Figure label={t(copy.debit)} value={query.data?.totals.debit} />
        <Figure
          label={t(copy.closing)}
          value={query.data?.closing}
          tone={tone}
          strong
          trust={kind === 'trust'}
        />
      </div>

      <DataTable
        caption={t(
          `${kind === 'trust' ? 'سجل الأمانات' : 'كشف الحساب'} — ${title}`,
          `${kind === 'trust' ? 'Trust ledger' : 'Statement of account'} — ${title}`,
        )}
        columns={columns}
        data={query.isPending ? undefined : rows}
        isLoading={query.isPending}
        getRowId={(r) => r.lineId}
        hideToolbar
        defaultPageSize={50}
        onRowClick={(r) => !r.isOpening && onOpenEntry(r.entryId)}
        rowClassName={(r) => (r.isOpening ? 'bg-muted/50' : undefined)}
        emptyState={
          <p className="py-8 text-center text-sm text-muted-foreground">
            {kind === 'trust'
              ? t('لا توجد حركات أمانات في هذه الفترة', 'No trust movements in this period')
              : t('لا توجد حركات في هذه الفترة', 'No movements in this period')}
          </p>
        }
      />
    </div>
  )
}

function Figure({
  label,
  value,
  tone = 'none',
  strong,
  trust,
}: {
  label: string
  value?: Fils
  tone?: 'none' | 'auto' | 'trust'
  strong?: boolean
  trust?: boolean
}) {
  return (
    <Card className={cn('py-4', trust && 'border-trust/40 bg-trust/5')}>
      <CardContent className="space-y-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        {value === undefined ? (
          <Skeleton className="h-6 w-24" />
        ) : (
          <Money
            value={value}
            tone={tone}
            className={strong ? 'text-xl font-semibold' : 'text-lg'}
          />
        )}
      </CardContent>
    </Card>
  )
}
