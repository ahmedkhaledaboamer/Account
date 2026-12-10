import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { ACCOUNT_TYPE_LABELS, type AccountType } from '../types'
import { t } from '@/lib/i18n'

const VARIANTS: Record<AccountType, BadgeVariant> = {
  asset: 'info',
  liability: 'warning',
  equity: 'secondary',
  revenue: 'success',
  expense: 'destructive',
}

export function AccountTypeBadge({ type }: { type: AccountType }) {
  return <Badge variant={VARIANTS[type]}>{t(ACCOUNT_TYPE_LABELS[type])}</Badge>
}
