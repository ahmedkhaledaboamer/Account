import { PieChartIcon } from 'lucide-react'
import { BarList } from '@/components/charts'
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
import { useFiscalYear, useIncomeStatement } from '@/features/reports'
import { plural, t } from '@/lib/i18n'
import { fils, sumBy, toDirhams, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import type { DashboardLinkComponent } from '../types'
import { MoreLink } from './more-link'

const TOP = 5
const SERVICE_FORMS = plural(
  { one: 'خدمة واحدة', two: 'خدمتين', few: 'خدمات', many: 'خدمة' },
  { one: 'service', other: 'services' },
)

/** Where this fiscal year's fees came from, by revenue account (largest first). */
export function RevenueMixCard({
  today,
  LinkComponent,
  className,
}: {
  today: ISODate
  LinkComponent: DashboardLinkComponent
  className?: string
}) {
  const f = useFormat()
  const fy = useFiscalYear(today)
  const statement = useIncomeStatement({ from: fy.from, to: today })
  const data = statement.data
  const total = data?.revenue.total ?? fils(0)
  const leaves = (data?.revenue.lines ?? [])
    .filter((l) => !l.isGroup && l.amount > 0)
    .sort((a, b) => b.amount - a.amount)
  const rest = fils(sumBy(leaves.slice(TOP), (l) => l.amount))
  const share = (amount: Fils) => (total > 0 ? f.percent((amount / total) * 100) : '')
  const items = leaves.slice(0, TOP).map((l) => ({
    key: l.id,
    label: t(l.label),
    value: toDirhams(l.amount),
    figure: <span className="num">{f.money(l.amount)}</span>,
    note: share(l.amount),
  }))
  if (rest > 0)
    items.push({
      key: 'other',
      label: t('أخرى', 'Other'),
      value: toDirhams(rest),
      figure: <span className="num">{f.money(rest)}</span>,
      note: share(rest),
    })

  return (
    <Card className={cn('gap-5', className)}>
      <CardHeader>
        <CardTitle>{t('مصادر الإيرادات', 'Revenue by service')}</CardTitle>
        <CardDescription>{t('منذ بداية السنة المالية', 'Fiscal year to date')}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 space-y-5">
        {statement.isError ? (
          <ErrorState error={statement.error} onRetry={() => void statement.refetch()} />
        ) : !data ? (
          <div className="space-y-4" aria-hidden>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-2" style={{ width: `${90 - i * 20}%` }} />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
            <PieChartIcon className="size-4" aria-hidden />
            {t('لا توجد إيرادات هذه السنة بعد.', 'No revenue this year yet.')}
          </p>
        ) : (
          <>
            <div className="space-y-1">
              <p className="text-2xl font-semibold tracking-tight">{f.money(total)}</p>
              <p className="text-xs text-muted-foreground">
                {t('موزعة على', 'Across')} {f.count(leaves.length, SERVICE_FORMS)}
              </p>
            </div>
            <BarList
              label={t('الإيرادات حسب الخدمة، الأكبر أولًا', 'Revenue by service, largest first')}
              barClassName="bg-chart-1"
              items={items}
            />
          </>
        )}
      </CardContent>
      <CardFooter className="justify-end border-t pt-5">
        <MoreLink
          LinkComponent={LinkComponent}
          destination={{ kind: 'income-statement', from: fy.from, to: today }}
        >
          {t('قائمة الدخل', 'Income statement')}
        </MoreLink>
      </CardFooter>
    </Card>
  )
}
