import type { Account, AccountType } from '@/domain/accounting'
import type { Id } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type { Account, AccountType, SystemAccountTag } from '@/domain/accounting'

export interface CreateAccountInput {
  parentId: Id
  code: string
  name: string
  nameEn?: string
  isGroup: boolean
  description?: string
  descriptionEn?: string
}

export interface UpdateAccountInput {
  code: string
  name: string
  nameEn?: string
  description?: string
  descriptionEn?: string
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, LocalizedText> = {
  asset: L('أصول', 'Assets'),
  liability: L('التزامات', 'Liabilities'),
  equity: L('حقوق ملكية', 'Equity'),
  revenue: L('إيرادات', 'Revenue'),
  expense: L('مصروفات', 'Expenses'),
}

export type AccountWithBalance = Account & { balance?: number }
