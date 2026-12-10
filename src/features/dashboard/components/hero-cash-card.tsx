import { LandmarkIcon } from 'lucide-react'
import { AreaTrend, Delta } from '@/components/charts'
import { Skeleton } from '@/components/ui/skeleton'
import { useAccountsIndex } from '@/features/accounts'
import { useAccountBalances } from '@/features/journal'
import { useMonthlyPositions } from '@/features/reports'
import { relativeChange } from '@/lib/chart-scale'
import { t } from '@/lib/i18n'
import { toDirhams } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { firmPosition } from '../hooks/dashboard-model'
import { TREND_MONTHS, type DashboardLinkComponent } from '../types'
import { compactTick, monthLabel } from './chart-utils'
import { MoreLink } from './more-link'

/** The dashboard's lead figure: the firm's own cash + bank, with its month-end trend. */
export function HeroCashCard({
  today,
  LinkComponent,
  className,
}: {
  today: ISODate
  LinkComponent: DashboardLinkComponent
  className?: string
}) {
  const f = useFormat()
  const accounts = useAccountsIndex()
  const { balances } = useAccountBalances({ to: today })
  const positions = useMonthlyPositions(TREND_MONTHS, today)
  const position = balances && accounts.data ? firmPosition(accounts.accounts, balances) : undefined
  const series = positions.data

  return (
    <section
      aria-labelledby="hero-cash-title"
      className={cn(
        'relative isolate flex flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-hero-from to-hero-to p-5 text-white shadow-sm ring-1 ring-white/10 sm:p-6',
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -end-20 -top-28 -z-10 size-80 rounded-full bg-sidebar-primary/15 blur-3xl"
      />
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 space-y-2">
          <h2
            id="hero-cash-title"
            className="flex flex-wrap items-center gap-2 text-sm font-medium text-white/75"
          >
            <LandmarkIcon className="size-4" aria-hidden />
            {t('النقدية والبنوك', 'Cash and banks')}
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-normal text-white/70">
              {t('أموال المكتب فقط', 'Firm money only')}
            </span>
          </h2>
          {position ? (
            <p className="text-4xl font-semibold tracking-tight sm:text-5xl">
              {f.money(position.liquid)}
            </p>
          ) : (
            <Skeleton className="h-12 w-72 max-w-full bg-white/15" />
          )}
          {position && series && (
            <Delta
              inverted
              change={relativeChange(position.liquid, series.at(-2)?.liquid)}
              context={t('مقارنة بنهاية الشهر الماضي', 'vs end of last month')}
            />
          )}
        </div>
        {position && (
          <dl className="grid grid-cols-2 gap-x-6 rounded-xl bg-white/8 px-4 py-3 text-sm">
            <div className="space-y-0.5">
              <dt className="text-xs text-white/60">{t('البنوك', 'Banks')}</dt>
              <dd className="num font-medium">{f.money(position.bank)}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-xs text-white/60">{t('الصندوق', 'Cash')}</dt>
              <dd className="num font-medium">{f.money(position.cash)}</dd>
            </div>
          </dl>
        )}
      </div>

      <div className="mt-6 flex-1">
        {series ? (
          <AreaTrend
            inverted
            className="text-sidebar-primary"
            height={150}
            label={t(
              `النقدية والبنوك في نهاية كل شهر خلال آخر ${TREND_MONTHS} شهرًا`,
              `Cash and banks at the end of each of the last ${TREND_MONTHS} months`,
            )}
            formatTick={(v) => compactTick(f, v)}
            points={series.map((p, i) => {
              const current = i === series.length - 1
              const when = current ? t('اليوم', 'Today') : f.monthYear(p.asOf)
              return {
                key: p.asOf,
                label: monthLabel(p.asOf, f),
                value: toDirhams(p.liquid),
                current,
                description: `${when}: ${f.money(p.liquid)}`,
              }
            })}
          />
        ) : positions.isError ? (
          <p className="text-sm text-white/70">
            {t('تعذّر تحميل الاتجاه.', "Couldn't load the trend.")}
          </p>
        ) : (
          <Skeleton className="h-[178px] w-full bg-white/10" />
        )}
      </div>

      <div className="mt-3 flex justify-end">
        <MoreLink LinkComponent={LinkComponent} destination={{ kind: 'balance-sheet' }} inverted>
          {t('المركز المالي', 'Balance sheet')}
        </MoreLink>
      </div>
    </section>
  )
}
