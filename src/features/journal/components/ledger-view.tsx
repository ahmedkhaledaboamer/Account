import { useMemo } from 'react'
import { BookOpenTextIcon, DownloadIcon, PrinterIcon } from 'lucide-react'
import { DateText, EmptyState, ErrorState, Money, PageHeader } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import { DatePicker } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { accountLabel, type LedgerRow } from '@/domain/accounting'
import { AccountSelect, AccountTypeBadge, useAccountsIndex } from '@/features/accounts'
import { downloadCsv } from '@/lib/csv'
import {
  endOfMonthISO,
  fiscalYearRange,
  startOfMonthISO,
  todayISO,
  vatPeriodFor,
} from '@/lib/dates'
import { formatMoneyForInput, type Fils } from '@/lib/money'
import type { Id, ISODate } from '@/types'
import { useLedger } from '../hooks/use-journal'
import { ENTRY_SOURCE_LABELS, type DateRangeFilter } from '../types'
import { displayName, getLang, t } from '@/lib/i18n'

export interface LedgerViewProps {
  accountId?: Id
  range: DateRangeFilter
  onChange: (next: { accountId?: Id; from?: ISODate; to?: ISODate }) => void
  onOpenEntry: (entryId: Id) => void
}

const OPENING_ID = '__opening__'
type Row = LedgerRow & { isOpening?: boolean }

const col = createDataTableColumnHelper<Row>()

export function LedgerView({ accountId, range, onChange, onOpenEntry }: LedgerViewProps) {
  const ledger = useLedger(accountId, range)
  const { byId } = useAccountsIndex()
  const account = accountId ? byId.get(accountId) : undefined

  const rows = useMemo<Row[]>(() => {
    const data = ledger.data
    if (!data) return []
    const opening: Row = {
      entryId: '',
      lineId: OPENING_ID,
      entryNumber: null,
      date: range.from ?? data.rows[0]?.date ?? todayISO(),
      memo: t('الرصيد الافتتاحي', 'Opening balance'),
      accountId: data.account.id,
      source: { type: 'opening' },
      debit: 0 as Row['debit'],
      credit: 0 as Row['credit'],
      balance: data.opening,
      isOpening: true,
    }
    return [opening, ...data.rows]
  }, [ledger.data, range.from])

  const showAccountColumn = !!account?.isGroup
  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('date', {
          header: t('التاريخ', 'Date'),
          enableSorting: false,
          meta: { type: 'date' },
          cell: (info) => (info.row.original.isOpening ? '' : <DateText value={info.getValue()} />),
        }),
        col.accessor((r) => r.entryNumber ?? '', {
          id: 'entry',
          header: t('رقم القيد', 'Entry no.'),
          enableSorting: false,
          meta: { className: 'num font-mono text-xs' },
          cell: (info) =>
            info.row.original.isOpening ? null : (
              <button
                type="button"
                className="hover:underline"
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenEntry(info.row.original.entryId)
                }}
              >
                {info.getValue()}
              </button>
            ),
        }),
        ...(showAccountColumn
          ? [
              col.accessor(
                (r) => {
                  const sub = byId.get(r.accountId)
                  return sub ? displayName(sub) : ''
                },
                {
                  id: 'account',
                  header: t('الحساب الفرعي', 'Sub-account'),
                  enableSorting: false,
                },
              ),
            ]
          : []),
        col.accessor((r) => r.lineMemo ?? r.memo, {
          id: 'memo',
          header: t('البيان', 'Description'),
          enableSorting: false,
          meta: { className: 'max-w-md' },
          cell: (info) => (
            <span className={info.row.original.isOpening ? 'font-medium' : undefined}>
              {info.getValue()}
              {!info.row.original.isOpening && info.row.original.source.type !== 'manual' && (
                <span className="ms-2 text-xs text-muted-foreground">
                  ({t(ENTRY_SOURCE_LABELS[info.row.original.source.type])})
                </span>
              )}
            </span>
          ),
        }),
        col.accessor('debit', {
          header: t('مدين', 'Debit'),
          enableSorting: false,
          meta: { type: 'money' },
          cell: (info) => (info.getValue() ? <Money value={info.getValue()} /> : ''),
          footer: () => (ledger.data ? <Money value={ledger.data.totals.debit} /> : null),
        }),
        col.accessor('credit', {
          header: t('دائن', 'Credit'),
          enableSorting: false,
          meta: { type: 'money' },
          cell: (info) => (info.getValue() ? <Money value={info.getValue()} /> : ''),
          footer: () => (ledger.data ? <Money value={ledger.data.totals.credit} /> : null),
        }),
        col.accessor('balance', {
          header: t('الرصيد', 'Balance'),
          enableSorting: false,
          meta: { type: 'money' },
          cell: (info) => <Money value={info.getValue()} tone="signed" className="font-medium" />,
          footer: () => (ledger.data ? <Money value={ledger.data.closing} tone="signed" /> : null),
        }),
      ]),
    [byId, ledger.data, onOpenEntry, showAccountColumn],
  )

  const today = todayISO()
  const presets: { label: string; from: ISODate; to: ISODate }[] = [
    { label: t('هذا الشهر', 'This month'), from: startOfMonthISO(today), to: endOfMonthISO(today) },
    { label: t('ربع ضريبي حالي', 'Current VAT quarter'), ...vatPeriodFor(today) },
    { label: t('السنة المالية', 'Fiscal year'), ...fiscalYearRange(today) },
  ]

  function exportCsv() {
    if (!ledger.data || !account) return
    downloadCsv(
      `ledger-${account.code}-${range.from ?? 'start'}-${range.to ?? 'end'}.csv`,
      [
        t('التاريخ', 'Date'),
        t('رقم القيد', 'Entry no.'),
        t('البيان', 'Description'),
        t('مدين', 'Debit'),
        t('دائن', 'Credit'),
        t('الرصيد', 'Balance'),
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

  return (
    <>
      <PageHeader
        title={t('دفتر الأستاذ', 'Ledger')}
        description={
          account
            ? accountLabel(account, getLang())
            : t(
                'اختر حسابًا لعرض حركته ورصيده',
                'Choose an account to see its movements and balance',
              )
        }
        actions={
          <>
            <Button variant="outline" disabled={!ledger.data} onClick={exportCsv}>
              <DownloadIcon />
              {t('تصدير CSV', 'Export CSV')}
            </Button>
            <Button variant="outline" disabled={!ledger.data} onClick={() => window.print()}>
              <PrinterIcon />
              {t('طباعة', 'Print')}
            </Button>
          </>
        }
      />

      <Card className="no-print mb-4">
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="min-w-72 flex-1 space-y-1.5">
            <Label htmlFor="ledger-account">{t('الحساب', 'Account')}</Label>
            <AccountSelect
              id="ledger-account"
              scope="all"
              value={accountId ?? null}
              onValueChange={(v) => onChange({ ...range, accountId: v ?? undefined })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ledger-from">{t('من', 'From')}</Label>
            <DatePicker
              id="ledger-from"
              clearable
              value={range.from ?? null}
              maxDate={range.to}
              onValueChange={(v) => onChange({ accountId, to: range.to, from: v ?? undefined })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ledger-to">{t('إلى', 'To')}</Label>
            <DatePicker
              id="ledger-to"
              clearable
              value={range.to ?? null}
              minDate={range.from}
              onValueChange={(v) => onChange({ accountId, from: range.from, to: v ?? undefined })}
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {presets.map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant={range.from === p.from && range.to === p.to ? 'secondary' : 'ghost'}
                onClick={() => onChange({ accountId, from: p.from, to: p.to })}
              >
                {p.label}
              </Button>
            ))}
            {(range.from || range.to) && (
              <Button size="sm" variant="ghost" onClick={() => onChange({ accountId })}>
                {t('كل الفترات', 'All time')}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {!accountId ? (
        <EmptyState
          icon={BookOpenTextIcon}
          title={t('لم يتم اختيار حساب', 'No account selected')}
          description={t(
            'اختر حسابًا من القائمة أعلاه، أو افتح دفتر الأستاذ من شجرة الحسابات.',
            'Choose an account from the list above, or open the ledger from the chart of accounts.',
          )}
        />
      ) : ledger.isError ? (
        <ErrorState error={ledger.error} onRetry={() => void ledger.refetch()} />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Summary
              label={t('الرصيد الافتتاحي', 'Opening balance')}
              value={ledger.data?.opening}
              loading={ledger.isPending}
            />
            <Summary
              label={t('إجمالي المدين', 'Total debits')}
              value={ledger.data?.totals.debit}
              loading={ledger.isPending}
            />
            <Summary
              label={t('إجمالي الدائن', 'Total credits')}
              value={ledger.data?.totals.credit}
              loading={ledger.isPending}
            />
            <Summary
              label={t('الرصيد الختامي', 'Closing balance')}
              value={ledger.data?.closing}
              loading={ledger.isPending}
              strong
            />
          </div>
          {account && (
            <p className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
              <AccountTypeBadge type={account.type} />
              {t(
                'الرصيد معروض على الطبيعة الطبيعية للحساب؛ القيم السالبة تعني رصيدًا عكسيًا.',
                "Balances follow the account's normal side; negative values mean the balance is on the opposite side.",
              )}
            </p>
          )}
          <DataTable
            caption={
              account
                ? t(
                    `دفتر أستاذ ${accountLabel(account, 'ar')}`,
                    `Ledger — ${accountLabel(account, 'en')}`,
                  )
                : t('دفتر الأستاذ', 'Ledger')
            }
            columns={columns}
            data={rows}
            isLoading={ledger.isPending}
            getRowId={(r) => r.lineId}
            hideToolbar
            defaultPageSize={100}
            onRowClick={(r) => !r.isOpening && onOpenEntry(r.entryId)}
            rowClassName={(r) => (r.isOpening ? 'bg-muted/50' : undefined)}
          />
        </>
      )}
    </>
  )
}

function Summary({
  label,
  value,
  loading,
  strong,
}: {
  label: string
  value?: Fils
  loading: boolean
  strong?: boolean
}) {
  return (
    <Card className="py-4">
      <CardContent className="space-y-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        {loading || value === undefined ? (
          <Skeleton className="h-7 w-28" />
        ) : (
          <Money
            value={value}
            tone={strong ? 'signed' : 'none'}
            className={strong ? 'text-xl font-semibold' : 'text-lg'}
          />
        )}
      </CardContent>
    </Card>
  )
}
