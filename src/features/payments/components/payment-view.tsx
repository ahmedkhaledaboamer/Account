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
import { useCancelPayment, usePayment } from '../hooks/use-payments'
import { PAYMENT_KIND_COPY, VOUCHER_STATUS_MAP } from '../types'
import { PaymentDocument } from './payment-document'
import { displayName, t } from '@/lib/i18n'

export interface PaymentViewProps {
  paymentId: Id
  onOpenEntry: (entryId: Id) => void
  onOpenClient: (clientId: Id) => void
}

export function PaymentView({ paymentId, onOpenEntry, onOpenClient }: PaymentViewProps) {
  const query = usePayment(paymentId)
  const settings = useFirmSettings()
  const { byId: clients } = useClientsIndex()
  const { byId: cases } = useCasesIndex()
  const { byId: accounts } = useAccountsIndex()
  const cancel = useCancelPayment()
  const [cancelOpen, setCancelOpen] = useState(false)

  if (query.isPending || settings.isPending) return <Skeleton className="h-[70vh] w-full" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  if (settings.isError) return <ErrorState error={settings.error} />
  const p = query.data
  const copy = PAYMENT_KIND_COPY[p.kind]
  const client = p.clientId ? clients.get(p.clientId) : undefined

  return (
    <>
      <div className="no-print">
        <PageHeader
          documentTitle={t(`سند صرف ${p.number}`, `Payment voucher ${p.number}`)}
          title={
            <span className="flex flex-wrap items-center gap-3">
              <span className="num">{p.number}</span>
              <StatusBadge status={p.status} map={VOUCHER_STATUS_MAP} />
              {copy.trust ? (
                <Badge variant="trust">{t(copy.label)}</Badge>
              ) : (
                <Badge variant="outline">{t(copy.label)}</Badge>
              )}
            </span>
          }
          description={
            client ? (
              <button
                type="button"
                className="hover:underline"
                onClick={() => onOpenClient(client.id)}
              >
                {displayName(client)}
              </button>
            ) : (
              p.payee
            )
          }
          actions={
            <>
              <Button variant="outline" onClick={() => onOpenEntry(p.journalEntryId)}>
                <BookOpenTextIcon />
                {t('القيد', 'Journal entry')}
              </Button>
              {p.status === 'posted' && (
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
      </div>
      <PaymentDocument
        voucher={p}
        firm={settings.data}
        client={client}
        kase={p.caseId ? cases.get(p.caseId) : undefined}
        payFrom={accounts.get(p.payFromAccountId)}
        debitAccount={p.debitAccountId ? accounts.get(p.debitAccountId) : undefined}
      />
      <CancelDocumentDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t(`إلغاء سند الصرف ${p.number}`, `Cancel payment voucher ${p.number}`)}
        description={
          copy.trust
            ? t(
                'سيُعكس القيد ويعود المبلغ إلى رصيد أمانة الموكل.',
                "The entry will be reversed and the amount returned to the client's trust balance.",
              )
            : t(
                'سيُعكس القيد ويعود المبلغ إلى الحساب المصروف منه.',
                'The entry will be reversed and the amount returned to the account it was paid from.',
              )
        }
        minDate={p.date}
        onConfirm={(input) => cancel.mutateAsync({ id: p.id, input })}
      />
    </>
  )
}
