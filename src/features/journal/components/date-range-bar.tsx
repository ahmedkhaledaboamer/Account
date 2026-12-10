import { DatePicker } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useFirmSettings } from '@/features/settings'
import {
  addDaysISO,
  endOfMonthISO,
  fiscalYearRange,
  startOfMonthISO,
  todayISO,
  vatPeriodFor,
} from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { DateRangeFilter } from '../types'
import { t } from '@/lib/i18n'

interface DateRangeBarProps {
  value: DateRangeFilter
  onChange: (next: DateRangeFilter) => void
  idPrefix: string
  className?: string
  /** Offer "كل الفترات" (clear both dates). Reports hide it: empty means the fiscal year there. */
  allowAll?: boolean
}

/** From / to pickers with quick presets (month, VAT quarter, fiscal year, all). */
export function DateRangeBar({
  value,
  onChange,
  idPrefix,
  className,
  allowAll = true,
}: DateRangeBarProps) {
  const today = todayISO()
  const settings = useFirmSettings().data
  const fyStart = settings?.fiscalYearStartMonth ?? 1
  const fiscalYear = fiscalYearRange(today, fyStart)
  const presets = [
    { label: t('هذا الشهر', 'This month'), from: startOfMonthISO(today), to: endOfMonthISO(today) },
    {
      label: t('ربع ضريبي حالي', 'Current VAT quarter'),
      ...vatPeriodFor(today, settings?.vat.periodAnchorMonth, settings?.vat.periodMonths),
    },
    { label: t('السنة المالية', 'Fiscal year'), ...fiscalYear },
    {
      label: t('السنة السابقة', 'Previous year'),
      ...fiscalYearRange(addDaysISO(fiscalYear.from, -1), fyStart),
    },
  ]
  return (
    <div className={cn('no-print flex flex-wrap items-end gap-3', className)}>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-from`}>{t('من', 'From')}</Label>
        <DatePicker
          id={`${idPrefix}-from`}
          clearable
          value={value.from ?? null}
          maxDate={value.to}
          onValueChange={(v) => onChange({ ...value, from: v ?? undefined })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-to`}>{t('إلى', 'To')}</Label>
        <DatePicker
          id={`${idPrefix}-to`}
          clearable
          value={value.to ?? null}
          minDate={value.from}
          onValueChange={(v) => onChange({ ...value, to: v ?? undefined })}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {presets.map((p) => (
          <Button
            key={p.label}
            size="sm"
            variant={value.from === p.from && value.to === p.to ? 'secondary' : 'ghost'}
            onClick={() => onChange({ from: p.from, to: p.to })}
          >
            {p.label}
          </Button>
        ))}
        {allowAll && (
          <Button
            size="sm"
            variant={!value.from && !value.to ? 'secondary' : 'ghost'}
            onClick={() => onChange({})}
          >
            {t('كل الفترات', 'All time')}
          </Button>
        )}
      </div>
    </div>
  )
}
