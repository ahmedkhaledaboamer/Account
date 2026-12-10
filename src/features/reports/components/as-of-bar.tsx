import { DatePicker } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { ISODate } from '@/types'
import { useAsOfPresets } from '../hooks/use-report-period'
import { t } from '@/lib/i18n'

/** "كما في" date with quick presets, for point-in-time reports. */
export function AsOfBar({
  value,
  onChange,
  id,
}: {
  value: ISODate
  onChange: (next: ISODate) => void
  id: string
}) {
  const presets = useAsOfPresets()
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1.5">
        <Label htmlFor={id}>{t('كما في تاريخ', 'As of')}</Label>
        <DatePicker id={id} value={value} onValueChange={(v) => v && onChange(v)} />
      </div>
      <div className="flex flex-wrap gap-1">
        {presets.map((p) => (
          <Button
            key={p.label}
            size="sm"
            variant={value === p.date ? 'secondary' : 'ghost'}
            onClick={() => onChange(p.date)}
          >
            {p.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
