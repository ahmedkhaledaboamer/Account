import { CheckCircle2Icon } from 'lucide-react'
import { ErrorState, Money } from '@/components/common'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useClientsIndex } from '@/features/clients'
import { useInvoices } from '@/features/invoices'
import { plural, t } from '@/lib/i18n'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { overdueSummary } from '../hooks/dashboard-model'
import type { DashboardLinkComponent } from '../types'

const LIMIT = 5
const DAY_FORMS = plural(
  { one: 'يوم واحد', two: 'يومين', few: 'أيام', many: 'يومًا' },
  { one: 'day', other: 'days' },
)

interface OverdueInvoicesCardProps {
  today: ISODate
  LinkComponent: DashboardLinkComponent
  className?: string
}

/** Issued invoices past their due date with a balance, most overdue first. */
export function OverdueInvoicesCard({ today, LinkComponent, className }: OverdueInvoicesCardProps) {
  const f = useFormat()
  const invoices = useInvoices()
  const clients = useClientsIndex()
  const summary = invoices.data ? overdueSummary(invoices.data, today) : undefined

  return (
    <Card className={cn('gap-5', className)}>
      <CardHeader>
        <CardTitle>{t('فواتير متأخرة السداد', 'Overdue invoices')}</CardTitle>
        <CardDescription>
          {summary && summary.count > 0 ? (
            <>
              {t('الإجمالي', 'Total')} <Money value={summary.balance} tone="none" />{' '}
              {t('· الأقدم أولًا', '· Oldest first')}
            </>
          ) : (
            t('الفواتير التي تجاوزت تاريخ استحقاقها', 'Invoices past their due date')
          )}
        </CardDescription>
        {summary && summary.count > 0 && (
          <CardAction>
            <LinkComponent
              destination={{ kind: 'overdue-invoices' }}
              className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {t('عرض الكل', 'View all')}{' '}
              <span className="num rounded-full bg-primary/10 px-1.5 text-xs">
                {f.integer(summary.count)}
              </span>
            </LinkComponent>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex-1">
        {invoices.isError ? (
          <ErrorState error={invoices.error} onRetry={() => void invoices.refetch()} />
        ) : !summary ? (
          <ListSkeleton />
        ) : summary.count === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <span className="flex size-10 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2Icon className="size-5 text-success" aria-hidden />
            </span>
            {t(
              'لا توجد فواتير متأخرة — كل المستحقات في مواعيدها.',
              'No overdue invoices — everything is on time.',
            )}
          </div>
        ) : (
          <ul className="-mx-2 space-y-1">
            {summary.items.slice(0, LIMIT).map(({ invoice, daysOverdue }) => (
              <li
                key={invoice.id}
                // Full name on hover (it may be cut off); kept off the link so screen readers don't repeat it.
                title={clients.nameOf(invoice.clientId)}
                className="relative flex items-center gap-3 rounded-lg px-2 py-2 transition-colors has-[a:hover]:bg-muted/60"
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-11 shrink-0 flex-col items-center justify-center rounded-lg leading-none',
                    daysOverdue > 30
                      ? 'bg-destructive/10 text-destructive'
                      : 'bg-warning/20 text-warning-foreground dark:bg-warning/15 dark:text-warning',
                  )}
                >
                  <span className="num text-sm font-semibold">{f.integer(daysOverdue)}</span>
                  <span className="mt-0.5 text-[10px]">{t('يوم', 'days')}</span>
                </span>
                {/* The amount shares the name's line, so the second line has room for the due date. */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <LinkComponent
                      destination={{ kind: 'invoice', id: invoice.id }}
                      dir="auto"
                      className="min-w-0 truncate text-sm font-medium after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                      {clients.nameOf(invoice.clientId)}
                      <span className="sr-only">
                        {' '}
                        —{' '}
                        {t(
                          `متأخرة ${f.count(daysOverdue, DAY_FORMS)}`,
                          `${f.count(daysOverdue, DAY_FORMS)} overdue`,
                        )}
                      </span>
                    </LinkComponent>
                    <Money value={invoice.balance} className="shrink-0 text-sm font-semibold" />
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="num" dir="ltr">
                      {invoice.number}
                    </span>{' '}
                    {t('· استحقت', '· Due')} {f.date(invoice.dueDate)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-5 w-24" />
        </div>
      ))}
    </div>
  )
}
