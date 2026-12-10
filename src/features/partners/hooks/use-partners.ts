import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { accountKeys } from '@/features/accounts'
import { journalKeys } from '@/features/journal'
import type { Id } from '@/types'
import { partnersRepository } from '../api'
import type { PartnerDepositInput, PartnerInput, PartnerUpdate } from '../types'
import { t } from '@/lib/i18n'

export const partnerKeys = {
  all: ['partners'] as const,
  overview: () => [...partnerKeys.all, 'overview'] as const,
}

export function usePartnersOverview() {
  return useQuery({
    queryKey: partnerKeys.overview(),
    queryFn: () => partnersRepository.overview(),
  })
}

/** Partners touch the chart of accounts and the books → refresh all of them. */
function useInvalidatePartners() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: partnerKeys.all }),
      qc.invalidateQueries({ queryKey: journalKeys.all }),
      qc.invalidateQueries({ queryKey: accountKeys.all }),
    ])
}

export function useCreatePartner() {
  const invalidate = useInvalidatePartners()
  return useMutation({
    mutationFn: (input: PartnerInput) => partnersRepository.create(input),
    onSuccess: invalidate,
    meta: {
      successMessage: t(
        'تمت إضافة الشريك وإنشاء حساب جاري له',
        'Partner added and a current account created',
      ),
      suppressErrorToast: true,
    },
  })
}

export function useUpdatePartner() {
  const invalidate = useInvalidatePartners()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: PartnerUpdate }) =>
      partnersRepository.update(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حفظ بيانات الشريك', 'Partner details saved'),
      suppressErrorToast: true,
    },
  })
}

export function usePartnerDeposit() {
  const invalidate = useInvalidatePartners()
  return useMutation({
    mutationFn: (input: PartnerDepositInput) => partnersRepository.deposit(input),
    onSuccess: invalidate,
    meta: {
      successMessage: t(
        'تم تسجيل إيداع الشريك وترحيل قيده',
        'Partner deposit recorded and its entry posted',
      ),
      suppressErrorToast: true,
    },
  })
}
