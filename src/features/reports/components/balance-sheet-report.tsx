import {
  LandmarkIcon,
  ReceiptIcon,
  ScaleIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { ErrorState, Money } from '@/components/common'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { downloadCsv } from '@/lib/csv'
import { todayISO } from '@/lib/dates'
import { fils, formatMoneyForInput, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate, Id } from '@/types'
import { useBalanceSheet } from '../hooks/use-reports'
import type { StatementSection } from '../types'
import { AsOfBar } from './as-of-bar'
import { BalancedBadge, ReportLayout } from './report-layout'
import { ReportStat, ReportStats } from './report-stats'
import { StatementTable } from './statement-table'
import { t } from '@/lib/i18n'

export interface BalanceSheetReportProps {
  asOf?: ISODate
  onChange: (asOf: ISODate) => void
  onOpenAccount: (accountId: Id, asOf: ISODate) => void
}

export function BalanceSheetReport({
  asOf: asOfParam,
  onChange,
  onOpenAccount,
}: BalanceSheetReportProps) {
  const f = useFormat()
  const asOf = asOfParam ?? todayISO()
  const query = useBalanceSheet(asOf)
  const bs = query.data
  const open = (id: Id) => onOpenAccount(id, asOf)

  const exportCsv = () => {
    if (!bs) return
    const rows = (section: string, s: StatementSection, totalLabel: string) => [
      ...s.lines.map((l) => [section, l.code ?? '', t(l.label), formatMoneyForInput(l.amount)]),
      [section, '', totalLabel, formatMoneyForInput(s.total)],
    ]
    downloadCsv(
      t(`المركز-المالي-${asOf}`, `balance-sheet-${asOf}`),
      [t('القسم', 'Section'), t('الكود', 'Code'), t('البند', 'Item'), t('المبلغ', 'Amount')],
      [
        ...rows(
          t('أصول المكتب', 'Firm assets'),
          bs.assets,
          t('إجمالي أصول المكتب', 'Total firm assets'),
        ),
        ...rows(
          t('أموال الموكلين', 'Client money'),
          bs.trust.assets,
          t('أموال الموكلين المحتفظ بها', 'Client money held'),
        ),
        ['', '', t('إجمالي الأصول', 'Total assets'), formatMoneyForInput(bs.totalAssets)],
        ...rows(
          t('الالتزامات', 'Liabilities'),
          bs.liabilities,
          t('إجمالي الالتزامات', 'Total liabilities'),
        ),
        ...rows(
          t('أمانات الموكلين', 'Client trust'),
          bs.trust.liabilities,
          t('أمانات واجبة الرد', 'Trust money owed to clients'),
        ),
        ...rows(t('حقوق الملكية', 'Equity'), bs.equity, t('إجمالي حقوق الملكية', 'Total equity')),
        [
          '',
          '',
          t('إجمالي الالتزامات وحقوق الملكية', 'Total liabilities and equity'),
          formatMoneyForInput(bs.totalLiabilitiesAndEquity),
        ],
      ],
    )
  }

  return (
    <ReportLayout
      title={t('المركز المالي', 'Balance sheet')}
      period={t(`كما في ${f.date(asOf, 'long')}`, `As of ${f.date(asOf, 'long')}`)}
      status={bs && <BalancedBadge ok={bs.isBalanced} />}
      onExportCsv={exportCsv}
      filters={<AsOfBar id="bs-asof" value={asOf} onChange={onChange} />}
    >
      {query.isPending ? (
        <Skeleton className="h-96 w-full" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        bs && (
          <div className={cn('space-y-4', query.isFetching && 'opacity-70')}>
            <ReportStats>
              <ReportStat
                label={t('أصول المكتب', 'Firm assets')}
                icon={LandmarkIcon}
                value={<Money value={bs.assets.total} tone="none" />}
                note={t('بدون أموال الموكلين', 'Excluding client money')}
              />
              <ReportStat
                label={t('الالتزامات', 'Liabilities')}
                icon={ReceiptIcon}
                value={<Money value={bs.liabilities.total} tone="none" />}
                note={
                  bs.assets.total > 0 &&
                  t(
                    `${f.percent((bs.liabilities.total / bs.assets.total) * 100)} من أصول المكتب`,
                    `${f.percent((bs.liabilities.total / bs.assets.total) * 100)} of firm assets`,
                  )
                }
              />
              <ReportStat
                label={t('حقوق الملكية', 'Equity')}
                icon={ScaleIcon}
                tone={bs.equity.total < 0 ? 'destructive' : 'default'}
                value={<Money value={bs.equity.total} tone="none" />}
                note={
                  <>
                    {t('منها نتيجة غير مقفلة', 'Incl. unclosed result')}{' '}
                    <Money value={fils(bs.retainedEarnings + bs.currentEarnings)} />
                  </>
                }
              />
              <ReportStat
                label={t('أمانات الموكلين', 'Client trust')}
                icon={ShieldCheckIcon}
                tone="trust"
                value={<Money value={bs.trust.liabilities.total} tone="none" />}
                note={t('تُعرض منفصلة عن أموال المكتب', 'Shown apart from firm money')}
              />
            </ReportStats>
            {bs.trust.difference !== 0 && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm"
              >
                <TriangleAlertIcon className="size-4 text-destructive" />
                {t(
                  'رصيد بنك الأمانات لا يطابق أمانات الموكلين بفارق',
                  "The trust bank balance doesn't match client trust; difference:",
                )}{' '}
                <Money value={bs.trust.difference} className="font-semibold" />
              </p>
            )}
            <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-1">
              <Card className="print-avoid-break">
                <CardHeader>
                  <CardTitle>{t('الأصول', 'Assets')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <StatementTable
                    caption={t('أصول المكتب', 'Firm assets')}
                    lines={bs.assets.lines}
                    total={{
                      label: t('إجمالي أصول المكتب', 'Total firm assets'),
                      amount: bs.assets.total,
                    }}
                    onOpenAccount={open}
                  />
                  <TrustBox>
                    <StatementTable
                      caption={t(
                        'أموال الموكلين المحتفظ بها (أمانات)',
                        'Client money held (trust)',
                      )}
                      lines={bs.trust.assets.lines}
                      total={{
                        label: t('إجمالي أموال الموكلين', 'Total client money'),
                        amount: bs.trust.assets.total,
                      }}
                      trust
                      onOpenAccount={open}
                    />
                  </TrustBox>
                  <GrandTotal label={t('إجمالي الأصول', 'Total assets')} amount={bs.totalAssets} />
                </CardContent>
              </Card>
              <Card className="print-avoid-break">
                <CardHeader>
                  <CardTitle>{t('الالتزامات وحقوق الملكية', 'Liabilities and equity')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <StatementTable
                    caption={t('الالتزامات', 'Liabilities')}
                    lines={bs.liabilities.lines}
                    total={{
                      label: t('إجمالي الالتزامات', 'Total liabilities'),
                      amount: bs.liabilities.total,
                    }}
                    onOpenAccount={open}
                  />
                  <TrustBox>
                    <StatementTable
                      caption={t('أمانات الموكلين (واجبة الرد)', 'Client trust (owed to clients)')}
                      lines={bs.trust.liabilities.lines}
                      total={{
                        label: t('إجمالي أمانات الموكلين', 'Total client trust'),
                        amount: bs.trust.liabilities.total,
                      }}
                      trust
                      onOpenAccount={open}
                    />
                  </TrustBox>
                  <StatementTable
                    caption={t('حقوق الملكية', 'Equity')}
                    lines={bs.equity.lines}
                    total={{
                      label: t('إجمالي حقوق الملكية', 'Total equity'),
                      amount: bs.equity.total,
                    }}
                    onOpenAccount={open}
                  />
                  <GrandTotal
                    label={t('إجمالي الالتزامات وحقوق الملكية', 'Total liabilities and equity')}
                    amount={bs.totalLiabilitiesAndEquity}
                  />
                </CardContent>
              </Card>
            </div>
            <p className="text-xs text-muted-foreground">
              {t(
                'أموال الموكلين تظهر في قسم مستقل: يقابل رصيدُ بنك الأمانات التزامَ ردّها للموكلين، ولا تدخل في أموال المكتب ولا أرباحه. الأرباح غير المقفلة تظهر ضمن حقوق الملكية حتى يُرحَّل قيد الإقفال.',
                "Client money is shown in its own section: the trust bank balance is matched by the obligation to return it to clients, and it's never part of the firm's money or profit. Unclosed profit shows under equity until the closing entry is posted.",
              )}
            </p>
          </div>
        )
      )}
    </ReportLayout>
  )
}

function TrustBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-trust/30 bg-trust/5 p-3 print:border-black/30 print:bg-transparent">
      <p className="mb-1 flex items-center gap-1 text-xs text-trust">
        <ShieldCheckIcon className="size-3.5" />
        {t('خارج أموال المكتب', "Not the firm's money")}
      </p>
      {children}
    </div>
  )
}

function GrandTotal({ label, amount }: { label: string; amount: Fils }) {
  return (
    <div className="flex items-center justify-between rounded-md border-2 border-foreground/80 px-3 py-2.5 font-bold">
      <span>{label}</span>
      <Money value={amount} currency={false} accounting />
    </div>
  )
}
