import { useState } from 'react'
import { BanIcon, BookOpenTextIcon } from 'lucide-react'
import { CancelDocumentDialog, ErrorState, PageHeader, StatusBadge } from '@/components/common'
import { PrintButton } from '@/components/print'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAccountsIndex } from '@/features/accounts'
import { useCasesIndex } from '@/features/cases'
import { useClientsIndex } from '@/features/clients'
import { useFirmSettings } from '@/features/settings'
import type { Id } from '@/types'
import { useCancelReceipt, useReceipt } from '../hooks/use-receipts'
import { RECEIPT_PURPOSE_LABELS, RECEIPT_STATUS_MAP } from '../types'
import { ReceiptDocument } from './receipt-document'
import { t } from '@/lib/i18n'

export interface ReceiptViewProps {
  receiptId: Id
  onOpenEntry: (entryId: Id) => void
  onOpenInvoice: (invoiceId: Id) => void
  onOpenClient: (clientId: Id) => void
}

export function ReceiptView({
  receiptId,
  onOpenEntry,
  onOpenInvoice,
  onOpenClient,
}: ReceiptViewProps) {
  const query = useReceipt(receiptId)
  const settings = useFirmSettings()
  const { byId: clients, nameOf: clientNameOf } = useClientsIndex()
  const { byId: cases } = useCasesIndex()
  const { byId: accounts } = useAccountsIndex()
  const cancel = useCancelReceipt()
  const [cancelOpen, setCancelOpen] = useState(false)

  if (query.isPending || settings.isPending) return <Skeleton className="h-[70vh] w-full" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  if (settings.isError) return <ErrorState error={settings.error} />
  const r = query.data

  return (
    <>
      <div className="no-print">
        <PageHeader
          documentTitle={t(`سند قبض ${r.number}`, `Receipt voucher ${r.number}`)}
          title={
            <span className="flex flex-wrap items-center gap-3">
              <span className="num">{r.number}</span>
              <StatusBadge status={r.status} map={RECEIPT_STATUS_MAP} />
              {r.purpose === 'trust' && (
                <Badge variant="trust">{t(RECEIPT_PURPOSE_LABELS.trust)}</Badge>
              )}
            </span>
          }
          description={
            <button
              type="button"
              className="hover:underline"
              onClick={() => onOpenClient(r.clientId)}
            >
              {clientNameOf(r.clientId)}
            </button>
          }
          actions={
            <>
              <Button variant="outline" onClick={() => onOpenEntry(r.journalEntryId)}>
                <BookOpenTextIcon />
                {t('القيد', 'Journal entry')}
              </Button>
              {r.status === 'posted' && (
                <Button
                  variant="outline"
                  className="text-destructive"
                  onClick={() => setCancelOpen(true)}
                >
                  <BanIcon />
                  {t('إلغاء السند', 'Cancel voucher')}
                </Button>
              )}
              <PrintButton />
            </>
          }
        />
        {r.allocationsView.length > 0 && (
          <p className="mb-4 flex flex-wrap gap-2 text-sm">
            {t('مخصص للفواتير:', 'Allocated to invoices:')}
            {r.allocationsView.map((a) => (
              <Button
                key={a.invoiceId}
                variant="link"
                className="num h-auto p-0"
                onClick={() => onOpenInvoice(a.invoiceId)}
              >
                {a.invoiceNumber}
              </Button>
            ))}
          </p>
        )}
      </div>
      <ReceiptDocument
        receipt={r}
        firm={settings.data}
        client={clients.get(r.clientId)}
        kase={r.caseId ? cases.get(r.caseId) : undefined}
        depositAccount={accounts.get(r.depositAccountId)}
      />
      <CancelDocumentDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t(`إلغاء سند القبض ${r.number}`, `Cancel receipt voucher ${r.number}`)}
        description={
          r.purpose === 'trust'
            ? t(
                'سيُعكس قيد الإيداع. يُرفض الإلغاء إذا كانت الأمانة قد صُرفت بالفعل (لا يجوز أن يصبح رصيد الموكل سالبًا).',
                "The deposit entry will be reversed. Cancelling is refused if the trust money has already been spent (a client's trust balance can't go negative).",
              )
            : t(
                'سيُعكس قيد التحصيل وتعود الفواتير المخصصة مستحقة بمبالغها.',
                'The collection entry will be reversed and the allocated invoices become due again for those amounts.',
              )
        }
        minDate={r.date}
        onConfirm={(input) => cancel.mutateAsync({ id: r.id, input })}
      />
    </>
  )
}
