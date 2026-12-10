import { Badge } from '@/components/ui/badge'
import type { StatusMap } from './status'
import { t } from '@/lib/i18n'

interface StatusBadgeProps<TStatus extends string> {
  status: TStatus
  map: StatusMap<TStatus>
  className?: string
}

/**
 * Renders a status using a per-document map, e.g.
 * const QUOTE_STATUS = { draft: { label: L('مسودة', 'Draft'), variant: 'secondary' }, ... } satisfies StatusMap<QuoteStatus>
 */
export function StatusBadge<TStatus extends string>({
  status,
  map,
  className,
}: StatusBadgeProps<TStatus>) {
  const config = map[status]
  return (
    <Badge variant={config.variant} className={className}>
      {t(config.label)}
    </Badge>
  )
}
