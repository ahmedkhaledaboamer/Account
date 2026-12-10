import {
  CheckIcon,
  FilePlus2Icon,
  FileTextIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState, Money, PageHeader, StatusBadge } from '@/components/common'
import { PrintButton } from '@/components/print'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCasesIndex } from '@/features/cases'
import { useClientsIndex } from '@/features/clients'
import { useCreateInvoiceFromQuote } from '@/features/invoices'
import { useFirmSettings } from '@/features/settings'
import type { Id, QuoteStatus } from '@/types'
import {
  QUOTE_STATUS_MESSAGES,
  useDeleteQuote,
  useQuote,
  useSetQuoteStatus,
} from '../hooks/use-quotes'
import { QUOTE_STATUS_MAP } from '../types'
import { QuoteDocument } from './quote-document'
import { t } from '@/lib/i18n'

export interface QuoteViewProps {
  quoteId: Id
  onEdit: (id: Id) => void
  onDeleted: () => void
  onOpenInvoice: (invoiceId: Id) => void
  onOpenClient: (clientId: Id) => void
}

export function QuoteView({
  quoteId,
  onEdit,
  onDeleted,
  onOpenInvoice,
  onOpenClient,
}: QuoteViewProps) {
  const query = useQuote(quoteId)
  const settings = useFirmSettings()
  const { byId: clients, nameOf: clientNameOf } = useClientsIndex()
  const { byId: cases } = useCasesIndex()
  const setStatus = useSetQuoteStatus()
  const remove = useDeleteQuote()
  const convert = useCreateInvoiceFromQuote()

  if (query.isPending || settings.isPending) return <Skeleton className="h-[70vh] w-full" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  if (settings.isError) return <ErrorState error={settings.error} />
  const q = query.data
  const move = (status: QuoteStatus) =>
    setStatus.mutate(
      { id: q.id, status },
      { onSuccess: () => toast.success(t(QUOTE_STATUS_MESSAGES[status])) },
    )
  const editable = !q.invoiceId && (q.status === 'draft' || q.status === 'sent')

  return (
    <>
      <div className="no-print">
        <PageHeader
          documentTitle={t(`عرض سعر ${q.number}`, `Quote ${q.number}`)}
          title={
            <span className="flex flex-wrap items-center gap-3">
              <span className="num">{q.number}</span>
              <StatusBadge status={q.displayStatus} map={QUOTE_STATUS_MAP} />
            </span>
          }
          description={
            <span>
              {q.title} —{' '}
              <button
                type="button"
                className="hover:underline"
                onClick={() => onOpenClient(q.clientId)}
              >
                {clientNameOf(q.clientId)}
              </button>{' '}
              · <Money value={q.totals.total} />
            </span>
          }
          actions={
            <>
              {q.status === 'accepted' && !q.invoiceId && (
                <Button
                  disabled={convert.isPending}
                  onClick={() =>
                    convert.mutate(q.id, { onSuccess: (inv) => onOpenInvoice(inv.id) })
                  }
                >
                  <FilePlus2Icon />
                  {t('تحويل إلى فاتورة', 'Convert to invoice')}
                </Button>
              )}
              {q.invoiceId && (
                <Button variant="outline" onClick={() => onOpenInvoice(q.invoiceId ?? '')}>
                  <FileTextIcon />
                  {t('الفاتورة المرتبطة', 'Linked invoice')}
                </Button>
              )}
              {!q.invoiceId && q.status === 'draft' && (
                <Button variant="outline" onClick={() => move('sent')}>
                  <SendIcon />
                  {t('تعليم كمُرسل', 'Mark as sent')}
                </Button>
              )}
              {!q.invoiceId && (q.status === 'draft' || q.status === 'sent') && (
                <>
                  <Button variant="outline" onClick={() => move('accepted')}>
                    <CheckIcon />
                    {t('قبول', 'Accept')}
                  </Button>
                  <Button variant="outline" onClick={() => move('rejected')}>
                    <XIcon />
                    {t('رفض', 'Reject')}
                  </Button>
                </>
              )}
              {!q.invoiceId && (q.status === 'accepted' || q.status === 'rejected') && (
                <Button variant="ghost" onClick={() => move('sent')}>
                  {t('إعادة فتح', 'Reopen')}
                </Button>
              )}
              {editable && (
                <Button variant="outline" onClick={() => onEdit(q.id)}>
                  <PencilIcon />
                  {t('تعديل', 'Edit')}
                </Button>
              )}
              {q.status === 'draft' && (
                <Button
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => remove.mutate(q.id, { onSuccess: onDeleted })}
                >
                  <Trash2Icon />
                  {t('حذف', 'Delete')}
                </Button>
              )}
              <PrintButton />
            </>
          }
        />
        {q.status === 'accepted' && !q.invoiceId && (
          <p className="mb-4 rounded-md border border-success/40 bg-success/10 p-3 text-sm">
            {t(
              'العرض مقبول. اضغط «تحويل إلى فاتورة» لإنشاء مسودة فاتورة بنفس البنود والضريبة، مربوطة بهذا العرض.',
              'The quote is accepted. Click “Convert to invoice” to create a draft invoice with the same lines and VAT, linked to this quote.',
            )}
          </p>
        )}
      </div>
      <QuoteDocument
        quote={q}
        firm={settings.data}
        client={clients.get(q.clientId)}
        kase={q.caseId ? cases.get(q.caseId) : undefined}
      />
    </>
  )
}
