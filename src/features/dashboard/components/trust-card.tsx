import { CheckCircle2Icon, ShieldCheckIcon, TriangleAlertIcon } from 'lucide-react'
import { BarList, Sparkline } from '@/components/charts'
import { ErrorState } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { useClientsIndex } from '@/features/clients'
import { useMonthlyPositions, useTrustReport } from '@/features/reports'
import { plural, t } from '@/lib/i18n'
import { fils, toDirhams } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { TREND_MONTHS, type DashboardLinkComponent } from '../types'
import { MoreLink } from './more-link'

const TOP = 3
const CLIENT_FORMS = plural(
  { one: 'موكل واحد', two: 'موكلان', few: 'موكلين', many: 'موكلًا' },
  { one: 'client', other: 'clients' },
)

/** Client money held in trust: shown on its own, never added to the firm's money. */
export function TrustCard({
  today,
  LinkComponent,
  className,
}: {
  today: ISODate
  LinkComponent: DashboardLinkComponent
  className?: string
}) {
  const f = useFormat()
  const trust = useTrustReport({ to: today })
  const positions = useMonthlyPositions(TREND_MONTHS, today)
  const clients = useClientsIndex()
  const report = trust.data
  const holders = report
    ? report.rows.filter((r) => r.closing > 0).sort((a, b) => b.closing - a.closing)
    : []

  return (
    <section
      aria-labelledby="trust-card-title"
      className={cn(
        'relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-trust/30 bg-card p-5 shadow-xs sm:p-6',
        className,
      )}
    >
      <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-trust" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="trust-card-title" className="text-sm font-medium text-muted-foreground">
            {t('أمانات الموكلين', 'Client trust')}
          </h2>
          <p className="text-xs text-muted-foreground/80">
            {t('منفصلة تمامًا عن أموال المكتب', 'Kept fully separate from firm money')}
          </p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-trust/12 text-trust">
          <ShieldCheckIcon className="size-4" aria-hidden />
        </span>
      </div>

      {trust.isError ? (
        <ErrorState error={trust.error} onRetry={() => void trust.refetch()} />
      ) : !report ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <p className="text-3xl font-semibold tracking-tight text-trust">
              {f.money(report.reconciliation.liability)}
            </p>
            {report.reconciliation.reconciled ? (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2Icon className="size-3.5 text-success" aria-hidden />
                {t('مطابقة لبنك الأمانات', 'Matches the trust bank')} ·{' '}
                {holders.length > 0
                  ? f.count(holders.length, CLIENT_FORMS)
                  : t('لا أرصدة', 'No balances')}
              </p>
            ) : (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-destructive">
                <TriangleAlertIcon className="size-3.5" aria-hidden />
                {t('فرق مطابقة:', 'Reconciliation difference:')}{' '}
                <span className="num">
                  {f.money(fils(report.reconciliation.liability - report.reconciliation.bank))}
                </span>
              </p>
            )}
          </div>
          {positions.data && (
            <Sparkline
              values={positions.data.map((p) => toDirhams(p.trust))}
              label={t(
                'رصيد الأمانات في نهاية كل شهر خلال آخر 12 شهرًا',
                'Trust balance at the end of each of the last 12 months',
              )}
              className="h-12 text-trust"
            />
          )}
          {holders.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-muted-foreground">
                {t('أكبر الأرصدة', 'Largest balances')}
              </p>
              <BarList
                label={t('أكبر أرصدة أمانات الموكلين', 'Largest client trust balances')}
                barClassName="bg-trust"
                items={holders.slice(0, TOP).map((r) => ({
                  key: r.clientId,
                  label: clients.nameOf(r.clientId),
                  value: toDirhams(r.closing),
                  figure: <span className="num">{f.money(r.closing)}</span>,
                }))}
              />
            </div>
          )}
        </>
      )}

      <div className="mt-auto flex justify-end pt-1">
        <MoreLink LinkComponent={LinkComponent} destination={{ kind: 'trust' }}>
          {t('أمانات كل موكل', 'Trust by client')}
        </MoreLink>
      </div>
    </section>
  )
}
