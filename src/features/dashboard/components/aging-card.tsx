import { CheckCircle2Icon } from 'lucide-react'
import { SegmentedBar } from '@/components/charts'
import { ErrorState } from '@/components/common'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AGING_LABELS, useAgingReport, type AgingBucket } from '@/features/reports'
import { t } from '@/lib/i18n'
import { fils, sumBy } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import type { DashboardLinkComponent } from '../types'
import { MoreLink } from './more-link'

/** Ordered buckets on one light→dark ramp: the older the debt, the stronger the colour. */
const BUCKETS: { key: AgingBucket; className: string }[] = [
  { key: 'current', className: 'bg-aging-1' },
  { key: 'd1_30', className: 'bg-aging-2' },
  { key: 'd31_60', className: 'bg-aging-3' },
  { key: 'd61_90', className: 'bg-aging-4' },
  { key: 'd90_plus', className: 'bg-aging-5' },
]

/** Fees owed by clients split by how long they have been due. */
export function AgingCard({
  today,
  LinkComponent,
  className,
}: {
  today: ISODate
  LinkComponent: DashboardLinkComponent
  className?: string
}) {
  const f = useFormat()
  const aging = useAgingReport(today)
  const totals = aging.data?.totals
  const owed = totals ? fils(sumBy(BUCKETS, (b) => totals[b.key])) : fils(0)
  const share = (amount: number) => (owed > 0 ? f.percent((amount / owed) * 100) : '')
  const overdue = totals ? owed - totals.current : 0

  return (
    <Card className={cn('gap-5', className)}>
      <CardHeader>
        <CardTitle>{t('أعمار الديون', 'Receivables aging')}</CardTitle>
        <CardDescription>
          {t('الأتعاب المستحقة حسب مدة التأخير', 'Fees owed by how long they are overdue')}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 space-y-5">
        {aging.isError ? (
          <ErrorState error={aging.error} onRetry={() => void aging.refetch()} />
        ) : !totals ? (
          <div className="space-y-4" aria-hidden>
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-2 w-full" />
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        ) : owed <= 0 ? (
          <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <CheckCircle2Icon className="size-4 text-success" aria-hidden />
            {t('لا توجد أتعاب مستحقة.', 'No fees are owed.')}
          </p>
        ) : (
          <>
            <div className="space-y-1">
              <p className="text-2xl font-semibold tracking-tight">{f.money(owed)}</p>
              <p className="text-xs text-muted-foreground">
                {overdue > 0 ? (
                  <>
                    {t('منها متأخر', 'Of which overdue')}{' '}
                    <span className="num font-medium text-destructive">
                      {f.money(fils(overdue))}
                    </span>{' '}
                    ({share(overdue)})
                  </>
                ) : (
                  t('لا شيء متأخر', 'Nothing is overdue')
                )}
              </p>
            </div>
            <SegmentedBar
              className="h-2.5"
              label={BUCKETS.map(
                (b) =>
                  `${t(AGING_LABELS[b.key])}: ${f.money(totals[b.key])} (${share(totals[b.key])})`,
              ).join(t('، ', ', '))}
              segments={BUCKETS.map((b) => ({
                key: b.key,
                value: totals[b.key],
                className: b.className,
                label: `${t(AGING_LABELS[b.key])}: ${f.money(totals[b.key])}`,
              }))}
            />
            <ul className="space-y-2 text-sm">
              {BUCKETS.map((b) => (
                <li key={b.key} className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className={cn('size-2.5 shrink-0 rounded-[3px]', b.className)}
                  />
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {t(AGING_LABELS[b.key])}
                  </span>
                  <span className="num font-medium">{f.money(totals[b.key])}</span>
                  <span className="num w-10 text-end text-xs text-muted-foreground">
                    {share(totals[b.key])}
                  </span>
                </li>
              ))}
            </ul>
            {totals.unapplied > 0 && (
              <p className="text-xs text-muted-foreground">
                {t('دفعات مقدمة غير مخصصة:', 'Unallocated advance payments:')}{' '}
                <span className="num">{f.money(totals.unapplied)}</span>
              </p>
            )}
          </>
        )}
      </CardContent>
      <CardFooter className="justify-end border-t pt-5">
        <MoreLink LinkComponent={LinkComponent} destination={{ kind: 'aging' }}>
          {t('تقرير أعمار الديون', 'Aging report')}
        </MoreLink>
      </CardFooter>
    </Card>
  )
}
