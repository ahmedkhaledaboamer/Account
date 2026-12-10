import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Id } from '@/types'
import { quotesRepository } from '../api'
import type { QuoteInput, QuoteStatus } from '../types'
import { L, type LocalizedText, t } from '@/lib/i18n'

export const quoteKeys = {
  all: ['quotes'] as const,
  list: (clientId?: Id) => [...quoteKeys.all, 'list', clientId ?? 'all'] as const,
  detail: (id: Id) => [...quoteKeys.all, 'detail', id] as const,
}

export const quoteQueryOptions = (id: Id) =>
  queryOptions({ queryKey: quoteKeys.detail(id), queryFn: () => quotesRepository.get(id) })

export function useQuotes(clientId?: Id) {
  return useQuery({
    queryKey: quoteKeys.list(clientId),
    queryFn: () => quotesRepository.list(clientId ? { clientId } : {}),
  })
}

export function useQuote(id: Id) {
  return useQuery(quoteQueryOptions(id))
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: quoteKeys.all })
}

export function useCreateQuote() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (input: QuoteInput) => quotesRepository.create(input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم حفظ عرض السعر', 'Quote saved'), suppressErrorToast: true },
  })
}

export function useUpdateQuote() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: QuoteInput }) =>
      quotesRepository.update(id, input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم حفظ عرض السعر', 'Quote saved'), suppressErrorToast: true },
  })
}

const STATUS_MESSAGES: Record<QuoteStatus, LocalizedText> = {
  draft: L('أُعيد العرض إلى مسودة', 'Quote moved back to draft'),
  sent: L('تم تعليم العرض كمُرسل', 'Quote marked as sent'),
  accepted: L(
    'تم قبول العرض — يمكنك الآن تحويله إلى فاتورة',
    'Quote accepted — you can now convert it to an invoice',
  ),
  rejected: L('تم تعليم العرض كمرفوض', 'Quote marked as rejected'),
}

export function useSetQuoteStatus() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, status }: { id: Id; status: QuoteStatus }) =>
      quotesRepository.setStatus(id, status),
    onSuccess: invalidate,
    meta: { errorMessage: t('تعذّر تغيير حالة العرض', "Couldn't change the quote's status") },
  })
}

export { STATUS_MESSAGES as QUOTE_STATUS_MESSAGES }

export function useDeleteQuote() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (id: Id) => quotesRepository.remove(id),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حذف المسودة', 'Draft deleted'),
      errorMessage: t('تعذّر حذف العرض', "Couldn't delete the quote"),
    },
  })
}
