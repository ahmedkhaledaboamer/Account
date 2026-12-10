import { useFirmSettings } from '@/features/settings'
import {
  addDaysISO,
  endOfMonthISO,
  fiscalYearRange,
  startOfMonthISO,
  todayISO,
  type DateRange,
} from '@/lib/dates'
import type { Formatters } from '@/lib/use-format'
import type { ISODate } from '@/types'
import type { ReportRange } from '../types'
import { t } from '@/lib/i18n'

/** Current fiscal year from the firm settings (Jan–Dec until settings load). */
export function useFiscalYear(today: ISODate = todayISO()): DateRange {
  const start = useFirmSettings().data?.fiscalYearStartMonth ?? 1
  return fiscalYearRange(today, start)
}

/** Range from the URL, or the fiscal year when neither bound is set. */
export function effectiveRange(range: ReportRange, fiscalYear: DateRange): ReportRange {
  return range.from || range.to
    ? { ...(range.from ? { from: range.from } : {}), ...(range.to ? { to: range.to } : {}) }
    : fiscalYear
}

export function periodLabel(range: ReportRange, f: Formatters): string {
  if (range.from && range.to)
    return t(
      `من ${f.date(range.from)} إلى ${f.date(range.to)}`,
      `From ${f.date(range.from)} to ${f.date(range.to)}`,
    )
  if (range.from)
    return t(`من ${f.date(range.from)} حتى اليوم`, `From ${f.date(range.from)} to today`)
  if (range.to) return t(`حتى ${f.date(range.to)}`, `Up to ${f.date(range.to)}`)
  return t('كل الفترات', 'All time')
}

/** Quick "as of" dates for point-in-time reports. */
export function useAsOfPresets(): { label: string; date: ISODate }[] {
  const today = todayISO()
  const fy = useFiscalYear(today)
  return [
    { label: t('اليوم', 'Today'), date: today },
    {
      label: t('نهاية الشهر الماضي', 'End of last month'),
      date: endOfMonthISO(addDaysISO(startOfMonthISO(today), -1)),
    },
    { label: t('نهاية السنة السابقة', 'End of last year'), date: addDaysISO(fy.from, -1) },
  ]
}
