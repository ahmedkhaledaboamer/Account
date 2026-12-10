import type { BadgeVariant } from '@/components/ui/badge'
import { type LocalizedText } from '@/lib/i18n-text'

export interface StatusConfig {
  label: LocalizedText
  variant: BadgeVariant
}

export type StatusMap<TStatus extends string> = Record<TStatus, StatusConfig>

/** Convert a status map into select/filter options. */
export function statusOptions<TStatus extends string>(map: StatusMap<TStatus>) {
  return (Object.keys(map) as TStatus[]).map((value) => ({ value, label: map[value].label }))
}
