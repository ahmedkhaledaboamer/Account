import type { LucideIcon } from 'lucide-react'
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  FileTextIcon,
  NotebookPenIcon,
  ShieldCheckIcon,
  UndoDotIcon,
  UsersIcon,
} from 'lucide-react'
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
import { ENTRY_SOURCE_LABELS, useJournalEntries, type EntrySourceType } from '@/features/journal'
import { t } from '@/lib/i18n'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { entryAmount, recentEntries } from '../hooks/dashboard-model'
import type { DashboardLinkComponent } from '../types'

const LIMIT = 6

const SOURCE_ICONS: Record<EntrySourceType, LucideIcon> = {
  manual: NotebookPenIcon,
  opening: NotebookPenIcon,
  invoice: FileTextIcon,
  receipt: ArrowDownToLineIcon,
  payment: ArrowUpFromLineIcon,
  trust: ShieldCheckIcon,
  partner: UsersIcon,
  reversal: UndoDotIcon,
}

/** Icon chip colour per source: money in, money out, client money, the rest neutral. */
const SOURCE_TONES: Partial<Record<EntrySourceType, string>> = {
  invoice: 'bg-chart-1/12 text-chart-1',
  receipt: 'bg-success/12 text-success',
  payment: 'bg-chart-2/12 text-chart-2',
  trust: 'bg-trust/12 text-trust',
}

/** The latest posted journal entries, whatever document produced them, as a timeline. */
export function RecentActivityCard({
  today,
  LinkComponent,
  className,
}: {
  today: ISODate
  LinkComponent: DashboardLinkComponent
  className?: string
}) {
  const f = useFormat()
  // This year's dates without the year, so the type, number and date fit on one line.
  const dateOf = (date: ISODate) =>
    f.date(date, date.slice(0, 4) === today.slice(0, 4) ? 'dayMonth' : 'medium')
  const entries = useJournalEntries()
  const recent = entries.data ? recentEntries(entries.data, LIMIT) : undefined

  return (
    <Card className={cn('gap-5', className)}>
      <CardHeader>
        <CardTitle>{t('آخر الحركات', 'Recent activity')}</CardTitle>
        <CardDescription>
          {t('أحدث القيود المرحّلة من كل المستندات', 'Latest posted entries from all documents')}
        </CardDescription>
        <CardAction>
          <LinkComponent
            destination={{ kind: 'journal' }}
            className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {t('دفتر اليومية', 'General journal')}
          </LinkComponent>
        </CardAction>
      </CardHeader>
      <CardContent className="flex-1">
        {entries.isError ? (
          <ErrorState error={entries.error} onRetry={() => void entries.refetch()} />
        ) : !recent ? (
          <div className="space-y-4" aria-hidden>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="h-9 flex-1" />
              </div>
            ))}
          </div>
        ) : recent.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            {t('لا توجد قيود مرحّلة بعد.', 'No posted entries yet.')}
          </p>
        ) : (
          <ol className="-mx-2">
            {recent.map((entry, i) => {
              const Icon = SOURCE_ICONS[entry.source.type]
              const trust = entry.source.type === 'trust'
              return (
                <li
                  key={entry.id}
                  className="relative flex gap-3 rounded-lg px-2 py-2 transition-colors has-[a:hover]:bg-muted/60"
                >
                  {/* Timeline connector down to the next entry's icon. */}
                  {i < recent.length - 1 && (
                    <span
                      aria-hidden
                      className="absolute start-[23.5px] top-11 -bottom-1 w-px bg-border"
                    />
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      'relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground',
                      SOURCE_TONES[entry.source.type],
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  {/* The amount shares the memo's line, so the second line has room for the date.
                      The memo is user text in either language: dir="auto" cuts it at its own end. */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <LinkComponent
                        destination={{ kind: 'entry', id: entry.id }}
                        dir="auto"
                        title={t(entry.memo || ENTRY_SOURCE_LABELS[entry.source.type])}
                        className="min-w-0 truncate text-sm font-medium after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                      >
                        {t(entry.memo || ENTRY_SOURCE_LABELS[entry.source.type])}
                      </LinkComponent>
                      <Money
                        value={entryAmount(entry)}
                        tone={trust ? 'trust' : 'none'}
                        className="shrink-0 text-sm font-medium"
                      />
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {t(ENTRY_SOURCE_LABELS[entry.source.type])}
                      {entry.source.number && (
                        <>
                          {' '}
                          <span className="num" dir="ltr">
                            {entry.source.number}
                          </span>
                        </>
                      )}{' '}
                      · {dateOf(entry.date)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
