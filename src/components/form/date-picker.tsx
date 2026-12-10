import * as React from 'react'
import { CalendarIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { parseISODate, toISODate, todayISO, isISODate } from '@/lib/dates'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { ISODate } from '@/types'
import { t } from '@/lib/i18n'

export interface DatePickerProps {
  id?: string
  value: ISODate | '' | null
  onValueChange: (value: ISODate | null) => void
  onBlur?: () => void
  placeholder?: string
  minDate?: ISODate
  maxDate?: ISODate
  disabled?: boolean
  clearable?: boolean
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
  'aria-label'?: string
}

/** Single-date picker storing ISO `yyyy-MM-dd`. Keyboard: Enter/Space opens, arrows navigate days. */
export const DatePicker = React.forwardRef<HTMLButtonElement, DatePickerProps>(
  (
    {
      id,
      value,
      onValueChange,
      onBlur,
      placeholder = t('اختر التاريخ', 'Pick a date'),
      minDate,
      maxDate,
      disabled,
      clearable = false,
      className,
      ...aria
    },
    ref,
  ) => {
    const f = useFormat()
    const [open, setOpen] = React.useState(false)
    const selected = value && isISODate(value) ? parseISODate(value) : undefined

    const disabledMatchers = [
      ...(minDate ? [{ before: parseISODate(minDate) }] : []),
      ...(maxDate ? [{ after: parseISODate(maxDate) }] : []),
    ]

    return (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) onBlur?.()
        }}
      >
        <div className="relative">
          <PopoverTrigger asChild>
            <Button
              ref={ref}
              id={id}
              variant="outline"
              disabled={disabled}
              className={cn(
                'w-full justify-start border-input bg-transparent px-3 font-normal aria-invalid:border-destructive dark:bg-input/30',
                !selected && 'text-muted-foreground',
                className,
              )}
              {...aria}
            >
              <CalendarIcon className="text-muted-foreground" />
              {selected ? f.date(selected, 'medium') : placeholder}
            </Button>
          </PopoverTrigger>
          {clearable && selected && !disabled && (
            <button
              type="button"
              onClick={() => onValueChange(null)}
              className="absolute end-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground"
              aria-label={t('مسح التاريخ', 'Clear date')}
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={(date) => {
              onValueChange(date ? toISODate(date) : null)
              setOpen(false)
              onBlur?.()
            }}
            disabled={disabledMatchers}
            autoFocus
          />
          <div className="flex justify-between border-t p-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onValueChange(todayISO())
                setOpen(false)
              }}
            >
              {t('اليوم', 'Today')}
            </Button>
            {clearable && (
              <Button variant="ghost" size="sm" onClick={() => onValueChange(null)}>
                {t('مسح', 'Clear')}
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
    )
  },
)
DatePicker.displayName = 'DatePicker'
