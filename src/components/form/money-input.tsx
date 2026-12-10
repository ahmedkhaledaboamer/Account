import * as React from 'react'
import { inputClassName } from '@/components/ui/input'
import { formatMoney, formatMoneyForInput, parseMoney, type Fils } from '@/lib/money'
import { useFormatStyle } from '@/lib/preferences'
import { cn } from '@/lib/utils'
import { t } from '@/lib/i18n'

export interface MoneyInputProps extends Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'value' | 'defaultValue' | 'onChange' | 'type'
> {
  /** Integer fils, or null when empty/invalid. */
  value: Fils | null
  onValueChange: (value: Fils | null) => void
  allowNegative?: boolean
  /** Show the "د.إ" adornment. Default true. */
  showCurrency?: boolean
}

/**
 * Amount input that edits dirhams but emits integer fils.
 * - Accepts Arabic (١٢٣) or Latin digits, Arabic separators (٫ ٬), commas.
 * - While focused shows the raw editable value; on blur shows grouped digits.
 * - Invalid text (e.g. 3 decimals, letters) emits null so validation can flag it.
 */
export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  (
    {
      value,
      onValueChange,
      allowNegative = false,
      showCurrency = true,
      className,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const digits = useFormatStyle()
    const [focused, setFocused] = React.useState(false)
    const [text, setText] = React.useState(() => (value === null ? '' : formatMoneyForInput(value)))

    const display = React.useCallback(
      (v: Fils | null) => (v === null ? '' : formatMoney(v, { digits, currency: false })),
      [digits],
    )

    // Sync when the value changes from outside (reset, programmatic set).
    React.useEffect(() => {
      if (focused) {
        const parsed = parseMoney(text)
        if (parsed !== value && !(text.trim() === '' && value === null)) {
          setText(value === null ? '' : formatMoneyForInput(value))
        }
      } else {
        setText(display(value))
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to external value / digit changes
    }, [value, display])

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value
      setText(next)
      if (next.trim() === '') {
        onValueChange(null)
        return
      }
      const parsed = parseMoney(next)
      if (parsed === null || (!allowNegative && parsed < 0)) {
        onValueChange(null)
        return
      }
      onValueChange(parsed)
    }

    return (
      <div className="relative">
        <input
          ref={ref}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          // Numbers are edited LTR for natural caret movement, aligned right to sit
          // next to the currency in an RTL layout (physical classes on purpose).
          dir="ltr"
          value={text}
          onChange={handleChange}
          onFocus={(e) => {
            setFocused(true)
            setText(value === null ? text : formatMoneyForInput(value))
            requestAnimationFrame(() => e.target.select())
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            if (value !== null) setText(display(value))
            onBlur?.(e)
          }}
          className={cn(inputClassName, 'num text-right', showCurrency && 'pl-12', className)}
          {...props}
        />
        {showCurrency && (
          <span
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-muted-foreground"
            aria-hidden="true"
          >
            {t('د.إ', 'AED')}
          </span>
        )}
      </div>
    )
  },
)
MoneyInput.displayName = 'MoneyInput'
