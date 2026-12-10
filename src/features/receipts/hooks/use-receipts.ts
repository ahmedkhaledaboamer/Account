import { queryOptions, useMutation, useQuery } from '@tanstack/react-query'
import { useInvalidateDocuments, type CancelInput } from '@/features/invoices'
import type { Id } from '@/types'
import { receiptsRepository } from '../api'
import type { ReceiptInput } from '../types'
import { t } from '@/lib/i18n'

export const receiptKeys = {
  all: ['receipts'] as const,
  list: (clientId?: Id) => [...receiptKeys.all, 'list', clientId ?? 'all'] as const,
  detail: (id: Id) => [...receiptKeys.all, 'detail', id] as const,
}

export const receiptQueryOptions = (id: Id) =>
  queryOptions({ queryKey: receiptKeys.detail(id), queryFn: () => receiptsRepository.get(id) })

export function useReceipts(clientId?: Id) {
  return useQuery({
    queryKey: receiptKeys.list(clientId),
    queryFn: () => receiptsRepository.list(clientId ? { clientId } : {}),
  })
}

export function useReceipt(id: Id) {
  return useQuery(receiptQueryOptions(id))
}

export function useCreateReceipt() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: (input: ReceiptInput) => receiptsRepository.create(input),
    onSuccess: invalidate,
    meta: {
      successMessage: t(
        'تم تسجيل سند القبض وترحيل قيده',
        'Receipt voucher recorded and its entry posted',
      ),
      suppressErrorToast: true,
    },
  })
}

export function useCancelReceipt() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: CancelInput }) =>
      receiptsRepository.cancel(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم إلغاء السند وعكس قيده', 'Voucher cancelled and its entry reversed'),
      suppressErrorToast: true,
    },
  })
}
