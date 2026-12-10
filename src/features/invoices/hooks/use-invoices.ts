import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Id } from '@/types'
import { invoicesRepository } from '../api'
import type { CancelInput, InvoiceInput } from '../types'
import { t } from '@/lib/i18n'

export const invoiceKeys = {
  all: ['invoices'] as const,
  list: (filter: { clientId?: Id; caseId?: Id } = {}) =>
    [...invoiceKeys.all, 'list', filter] as const,
  open: (clientId: Id) => [...invoiceKeys.all, 'open', clientId] as const,
  detail: (id: Id) => [...invoiceKeys.all, 'detail', id] as const,
}

export const invoiceQueryOptions = (id: Id) =>
  queryOptions({ queryKey: invoiceKeys.detail(id), queryFn: () => invoicesRepository.get(id) })

export function useInvoices(filter: { clientId?: Id; caseId?: Id } = {}) {
  return useQuery({
    queryKey: invoiceKeys.list(filter),
    queryFn: () => invoicesRepository.list(filter),
  })
}

export function useOpenInvoices(clientId: Id | undefined) {
  return useQuery({
    queryKey: invoiceKeys.open(clientId ?? ''),
    queryFn: () => invoicesRepository.openForClient(clientId ?? ''),
    enabled: !!clientId,
  })
}

export function useInvoice(id: Id) {
  return useQuery(invoiceQueryOptions(id))
}

/** Documents change journal-derived books and linked quotes/receipts → refresh them all. */
export function useInvalidateDocuments() {
  const qc = useQueryClient()
  return () =>
    Promise.all(
      ['invoices', 'quotes', 'receipts', 'payments', 'journal'].map((key) =>
        qc.invalidateQueries({ queryKey: [key] }),
      ),
    )
}

export function useCreateInvoice() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: (input: InvoiceInput) => invoicesRepository.createDraft(input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حفظ مسودة الفاتورة', 'Draft invoice saved'),
      suppressErrorToast: true,
    },
  })
}

export function useUpdateInvoice() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: InvoiceInput }) =>
      invoicesRepository.updateDraft(id, input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم حفظ الفاتورة', 'Invoice saved'), suppressErrorToast: true },
  })
}

export function useDeleteInvoice() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: (id: Id) => invoicesRepository.deleteDraft(id),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حذف المسودة', 'Draft deleted'),
      errorMessage: t('تعذّر حذف المسودة', "Couldn't delete the draft"),
    },
  })
}

export function useIssueInvoice() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: (id: Id) => invoicesRepository.issue(id),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم إصدار الفاتورة وترحيل قيدها', 'Invoice issued and its entry posted'),
      suppressErrorToast: true,
    },
  })
}

export function useCreateInvoiceFromQuote() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: (quoteId: Id) => invoicesRepository.createFromQuote(quoteId),
    onSuccess: invalidate,
    meta: {
      successMessage: t(
        'تم إنشاء مسودة فاتورة من عرض السعر',
        'Draft invoice created from the quote',
      ),
      errorMessage: t('تعذّر تحويل العرض إلى فاتورة', "Couldn't convert the quote to an invoice"),
    },
  })
}

export function useCancelInvoice() {
  const invalidate = useInvalidateDocuments()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: CancelInput }) =>
      invoicesRepository.cancel(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم إلغاء الفاتورة وعكس قيدها', 'Invoice cancelled and its entry reversed'),
      suppressErrorToast: true,
    },
  })
}
