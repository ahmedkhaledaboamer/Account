import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ListTreeIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { Money } from '@/components/common'
import { ErrorState } from '@/components/common'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import type { TrialBalanceRow } from '@/domain/accounting'
import { DateRangeBar, useTrialBalance } from '@/features/journal'
import { downloadCsv } from '@/lib/csv'
import { fils, formatMoneyForInput, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { effectiveRange, periodLabel, useFiscalYear } from '../hooks/use-report-period'
import type { ReportRange } from '../types'
import { BalancedBadge, ReportLayout } from './report-layout'
import { ReportStat, ReportStats } from './report-stats'
import { displayName, L, t } from '@/lib/i18n'

export interface TrialBalanceReportProps {
  range: ReportRange
  includeGroups: boolean
  onChange: (next: ReportRange & { groups?: boolean }) => void
  onOpenAccount: (accountId: Id, range: ReportRange) => void
}

const PAIRS = [
  ['opening', L('الرصيد الافتتاحي', 'Opening balance')],
  ['period', L('حركة الفترة', 'Period movement')],
  ['closing', L('الرصيد الختامي', 'Closing balance')],
] as const

export function TrialBalanceReport({
  range,
  includeGroups,
  onChange,
  onOpenAccount,
}: TrialBalanceReportProps) {
  const f = useFormat()
  const period = effectiveRange(range, useFiscalYear())
  const query = useTrialBalance(period, includeGroups)
  const tb = query.data

  const exportCsv = () =>
    tb &&
    downloadCsv(
      t(
        `ميزان-المراجعة-${period.from ?? 'البداية'}-${period.to ?? 'اليوم'}`,
        `trial-balance-${period.from ?? 'start'}-${period.to ?? 'today'}`,
      ),
      [
        t('الكود', 'Code'),
        t('الحساب', 'Account'),
        t('افتتاحي مدين', 'Opening debit'),
        t('افتتاحي دائن', 'Opening credit'),
        t('حركة مدين', 'Period debit'),
        t('حركة دائن', 'Period credit'),
        t('ختامي مدين', 'Closing debit'),
        t('ختامي دائن', 'Closing credit'),
      ],
      [
        ...tb.rows.map((r) => [
          r.account.code,
          displayName(r.account),
          ...PAIRS.flatMap(([k]) => [
            formatMoneyForInput(r[k].debit),
            formatMoneyForInput(r[k].credit),
          ]),
        ]),
        [
          '',
          t('الإجمالي', 'Total'),
          ...PAIRS.flatMap(([k]) => [
            formatMoneyForInput(tb.totals[k].debit),
            formatMoneyForInput(tb.totals[k].credit),
          ]),
        ],
      ],
    )

  return (
    <ReportLayout
      title={t('ميزان المراجعة', 'Trial balance')}
      period={periodLabel(period, f)}
      status={tb && <BalancedBadge ok={tb.isBalanced} />}
      onExportCsv={exportCsv}
      filters={
        <div className="flex flex-wrap items-end justify-between gap-4">
          <DateRangeBar
            idPrefix="tb"
            value={period}
            allowAll={false}
            onChange={(next) => onChange({ ...next, groups: includeGroups })}
          />
          <div className="flex items-center gap-2">
            <Switch
              id="tb-groups"
              checked={includeGroups}
              onCheckedChange={(groups) => onChange({ ...range, groups })}
            />
            <Label htmlFor="tb-groups">{t('إظهار الحسابات الرئيسية', 'Show group accounts')}</Label>
          </div>
        </div>
      }
    >
      {query.isPending ? (
        <Skeleton className="h-96 w-full" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <div className="space-y-4">
          {tb && (
            <ReportStats>
              <ReportStat
                label={t('مدين خلال الفترة', 'Period debits')}
                icon={ArrowDownLeftIcon}
                value={<Money value={tb.totals.period.debit} tone="none" />}
              />
              <ReportStat
                label={t('دائن خلال الفترة', 'Period credits')}
                icon={ArrowUpRightIcon}
                value={<Money value={tb.totals.period.credit} tone="none" />}
              />
              <ReportStat
                label={t('الفرق', 'Difference')}
                icon={tb.isBalanced ? CheckCircle2Icon : TriangleAlertIcon}
                tone={tb.isBalanced ? 'success' : 'destructive'}
                value={
                  <Money
                    value={fils(tb.totals.closing.debit - tb.totals.closing.credit)}
                    tone="none"
                  />
                }
                note={
                  tb.isBalanced
                    ? t('المدين يساوي الدائن', 'Debits equal credits')
                    : t('راجع القيود غير المتوازنة', 'Check for unbalanced entries')
                }
              />
              <ReportStat
                label={t('حسابات لها أرصدة أو حركة', 'Accounts with activity')}
                icon={ListTreeIcon}
                value={
                  <span className="num">
                    {f.integer(tb.rows.filter((r) => !r.account.isGroup).length)}
                  </span>
                }
              />
            </ReportStats>
          )}
          <div className="overflow-x-auto rounded-lg border print:overflow-visible print:border-0">
            <table
              className={cn('w-full text-sm print:text-[8.5pt]', query.isFetching && 'opacity-70')}
            >
              <caption className="sr-only">
                {t('ميزان المراجعة', 'Trial balance')} {periodLabel(period, f)}
              </caption>
              <thead className="bg-muted/50 text-xs print:bg-transparent">
                <tr>
                  <th scope="col" rowSpan={2} className="px-3 py-2 text-start font-medium">
                    {t('الحساب', 'Account')}
                  </th>
                  {PAIRS.map(([k, label]) => (
                    <th
                      key={k}
                      scope="colgroup"
                      colSpan={2}
                      className="border-s px-3 py-2 text-center font-medium"
                    >
                      {t(label)}
                    </th>
                  ))}
                </tr>
                <tr className="border-b">
                  {PAIRS.map(([k]) => (
                    <Sides key={k} />
                  ))}
                </tr>
              </thead>
              <tbody>
                {tb?.rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-muted-foreground">
                      {t('لا توجد حركات في هذه الفترة', 'No movements in this period')}
                    </td>
                  </tr>
                )}
                {tb?.rows.map((r) => (
                  <Row
                    key={r.account.id}
                    row={r}
                    indent={includeGroups}
                    onOpen={() => onOpenAccount(r.account.id, period)}
                  />
                ))}
              </tbody>
              {tb && (
                <tfoot>
                  <tr className="border-t-2 border-foreground/70 font-semibold">
                    <th scope="row" className="px-3 py-2 text-start">
                      {t('الإجمالي', 'Total')}
                    </th>
                    {PAIRS.map(([k]) => (
                      <Cells
                        key={k}
                        debit={tb.totals[k].debit}
                        credit={tb.totals[k].credit}
                        showZero
                      />
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </ReportLayout>
  )
}

function Sides() {
  return (
    <>
      <th scope="col" className="border-s px-3 py-1.5 text-end font-normal text-muted-foreground">
        {t('مدين', 'Debit')}
      </th>
      <th scope="col" className="px-3 py-1.5 text-end font-normal text-muted-foreground">
        {t('دائن', 'Credit')}
      </th>
    </>
  )
}

function Cells({ debit, credit, showZero }: { debit: Fils; credit: Fils; showZero?: boolean }) {
  return (
    <>
      <td className="border-s px-3 py-1.5 text-end">
        {debit || showZero ? <Money value={debit} currency={false} /> : ''}
      </td>
      <td className="px-3 py-1.5 text-end">
        {credit || showZero ? <Money value={credit} currency={false} /> : ''}
      </td>
    </>
  )
}

function Row({
  row,
  indent,
  onOpen,
}: {
  row: TrialBalanceRow
  indent: boolean
  onOpen: () => void
}) {
  return (
    <tr
      className={cn(
        'border-b last:border-0 hover:bg-muted/40',
        row.account.isGroup && 'bg-muted/30 font-medium',
      )}
    >
      <th
        scope="row"
        className="px-3 py-1.5 text-start font-normal"
        style={indent ? { paddingInlineStart: `${0.75 + row.depth}rem` } : undefined}
      >
        <button
          type="button"
          onClick={onOpen}
          className="text-start hover:underline focus-visible:underline focus-visible:outline-none"
          title={t('فتح دفتر الأستاذ', 'Open ledger')}
        >
          <span className="num me-2 font-mono text-xs text-muted-foreground">
            {row.account.code}
          </span>
          <span className={cn(row.account.isGroup && 'font-medium')}>
            {displayName(row.account)}
          </span>
        </button>
      </th>
      {PAIRS.map(([k]) => (
        <Cells key={k} debit={row[k].debit} credit={row[k].credit} />
      ))}
    </tr>
  )
}
