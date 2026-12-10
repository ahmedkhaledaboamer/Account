import * as React from 'react'
import { Input } from '@/components/ui/input'
import { toLatinDigits } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface NumberInputProps extends Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'value' | 'defaultValue' | 'onChange' | 'type'
> {
  value: number | null
  onValueChange: (value: number | null) => void
  /** Allow decimals (e.g. VAT rate 2.5). Default false (integers). */
  decimal?: boolean
  allowNegative?: boolean
}

/** Plain number input accepting Arabic or Latin digits. For money use MoneyInput. */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ value, onValueChange, decimal = false, allowNegative = false, className, ...props }, ref) => {
    const [text, setText] = React.useState(value === null ? '' : String(value))

    React.useEffect(() => {
      const current = text.trim() === '' ? null : Number(toLatinDigits(text))
      if (current !== value) setText(value === null ? '' : String(value))
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only sync on external change
    }, [value])

    const pattern = decimal
      ? allowNegative
        ? /^-?\d*\.?\d*$/
        : /^\d*\.?\d*$/
      : allowNegative
        ? /^-?\d*$/
        : /^\d*$/

    return (
      <Input
        ref={ref}
        type="text"
        inputMode={decimal ? 'decimal' : 'numeric'}
        dir="ltr"
        autoComplete="off"
        value={text}
        onChange={(e) => {
          const raw = toLatinDigits(e.target.value).replace(/\s/g, '')
          if (!pattern.test(raw)) return // ignore keystrokes that can't form a number
          setText(e.target.value)
          if (raw === '' || raw === '-' || raw === '.') onValueChange(null)
          else onValueChange(Number(raw))
        }}
        className={cn('num text-right', className)}
        {...props}
      />
    )
  },
)
NumberInput.displayName = 'NumberInput'
