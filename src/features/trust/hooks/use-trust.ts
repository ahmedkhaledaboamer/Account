import { useMutation, useQueryClient } from '@tanstack/react-query'
import { journalKeys } from '@/features/journal'
import { trustRepository } from '../api'
import type { TrustTransactionInput } from '../types'
import { t } from '@/lib/i18n'

export function useRecordTrustTransaction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: TrustTransactionInput) => trustRepository.record(input),
    // Trust movements are journal entries → every derived book changes.
    onSuccess: () => qc.invalidateQueries({ queryKey: journalKeys.all }),
    meta: {
      successMessage: t(
        'تم تسجيل حركة الأمانة وترحيل قيدها',
        'Trust transaction recorded and its entry posted',
      ),
      suppressErrorToast: true,
    },
  })
}
