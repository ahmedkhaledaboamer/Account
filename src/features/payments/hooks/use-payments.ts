import { queryOptions, useMutation, useQuery } from '@tanstack/react-query'
import { useInvalidateDocuments, type CancelInput } from '@/features/invoices'
import type { Id } from '@/types'
import { paymentsRepository } from '../api'
import type { PaymentInput } from '../types'
import { t } from '@/lib/i18n'

export const paymentKeys = {
  all: ['payments'] as const,
  list: (clientId?: Id) => [...paymentKeys.all, 'list', clientId ?? 'all'] as const,
  detail: (id: Id) => [...paymentKeys.all, 'detail', id] as const,
}

export const paymentQueryOptions = (id: Id) =>
  queryOptions({ queryKey: paymentKeys.detail(id), queryFn: () => paymentsRepository.get(id) })

export function usePayments(clientId?: Id) {
  return useQuery({
    queryKey: paymentKeys.list(clientId),
    queryFn: () => paymentsRepository.list(clientId ? { clientId } : {}),
  })
}

export function usePayment(id: Id) {
  return useQuery(paymentQueryOptions(id))
}

export function useCreatePayment() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: (input: PaymentInput) => paymentsRepository.create(input),
    onSuccess: invalidate,
    meta: {
      successMessage: t(
        'تم تسجيل سند الصرف وترحيل قيده',
        'Payment voucher recorded and its entry posted',
      ),
      suppressErrorToast: true,
    },
  })
}

export function useCancelPayment() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: CancelInput }) =>
      paymentsRepository.cancel(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم إلغاء السند وعكس قيده', 'Voucher cancelled and its entry reversed'),
      suppressErrorToast: true,
    },
  })
}
