import type { DateStyle } from '@/lib/dates'
import { useFormat } from '@/lib/use-format'
import type { ISODate } from '@/types'

interface DateTextProps {
  value: ISODate | null | undefined
  style?: DateStyle
  fallback?: string
  className?: string
}

/** Localized date wrapped in a semantic <time> element. */
export function DateText({ value, style = 'medium', fallback = '—', className }: DateTextProps) {
  const f = useFormat()
  if (!value) return <span className={className}>{fallback}</span>
  return (
    <time dateTime={value} className={className}>
      {f.date(value, style)}
    </time>
  )
}
