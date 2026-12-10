import { type FormatMoneyOptions, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'

interface MoneyProps extends Omit<FormatMoneyOptions, 'digits'> {
  value: Fils
  /**
   * - "auto": negative amounts in red
   * - "signed": positive green / negative red (e.g. net income)
   * - "trust": client trust funds — always rendered in the trust color
   * - "none": inherit color
   */
  tone?: 'auto' | 'signed' | 'trust' | 'none'
  className?: string
}

/** Formatted AED amount with tabular digits, in the UI language. */
export function Money({ value, tone = 'auto', className, ...options }: MoneyProps) {
  const f = useFormat()
  return (
    <span
      className={cn(
        'num whitespace-nowrap',
        tone === 'auto' && value < 0 && 'text-destructive',
        tone === 'signed' && (value < 0 ? 'text-destructive' : value > 0 ? 'text-success' : ''),
        tone === 'trust' && 'text-trust',
        className,
      )}
    >
      {f.money(value, options)}
    </span>
  )
}
