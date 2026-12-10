import { useCallback } from 'react'
import { useAccountsIndex } from '@/features/accounts'
import type { Fils } from '@/lib/money'
import { createId } from '@/lib/utils'
import type { CaseType, Id } from '@/types'

/** One editable line of a quote / invoice form. */
export interface LineDraft {
  uid: string
  description: string
  amount: Fils | null
  revenueAccountId: Id
}

/** Revenue account code per case type (seeded chart: 4101–4104), consultations otherwise. */
const REVENUE_CODE_BY_CASE_TYPE: Record<CaseType, string> = {
  civil: '4101',
  criminal: '4102',
  commercial: '4103',
  personal_status: '4104',
}

export function useDefaultRevenueAccount() {
  const { accounts } = useAccountsIndex()
  return useCallback(
    (caseType?: CaseType): Id => {
      const code = caseType ? REVENUE_CODE_BY_CASE_TYPE[caseType] : '42'
      const byCode = accounts.find((a) => a.code === code && !a.isGroup && a.isActive)
      return (
        byCode?.id ??
        accounts.find((a) => a.type === 'revenue' && !a.isGroup && a.isActive)?.id ??
        ''
      )
    },
    [accounts],
  )
}

export const newLine = (revenueAccountId: Id = ''): LineDraft => ({
  uid: createId('ln'),
  description: '',
  amount: null,
  revenueAccountId,
})
