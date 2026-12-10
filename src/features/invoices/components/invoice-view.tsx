import { useState } from 'react'
import { toast } from 'sonner'
import {
  BanIcon,
  BookOpenTextIcon,
  CheckCircle2Icon,
  FileSignatureIcon,
  HandCoinsIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react'
import {
  CancelDocumentDialog,
  DateText,
  ErrorState,
  Money,
  PageHeader,
  StatusBadge,
} from '@/components/common'
import { PrintButton } from '@/components/print'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCasesIndex } from '@/features/cases'
import { useClientsIndex } from '@/features/clients'
import { useFirmSettings } from '@/features/settings'
import { getErrorIssues } from '@/lib/errors'
import type { Id } from '@/types'
import {
  useCancelInvoice,
  useDeleteInvoice,
  useInvoice,
  useIssueInvoice,
} from '../hooks/use-invoices'
import { INVOICE_STATUS_MAP } from '../types'
import { InvoiceDocument } from './invoice-document'
import { displayName, t } from '@/lib/i18n'

export interface InvoiceViewProps {
  invoiceId: Id
  onEdit: (id: Id) => void
  onDeleted: () => void
  onOpenEntry: (entryId: Id) => void
  onOpenQuote: (quoteId: Id) => void
  onOpenClient: (clientId: Id) => void
  onOpenReceipt: (receiptId: Id) => void
  onRecordReceipt: (clientId: Id, invoiceId: Id) => void
}

export function InvoiceView(props: InvoiceViewProps) {
  const { invoiceId } = props
  const query = useInvoice(invoiceId)
  const settings = useFirmSettings()
  const { byId: clients } = useClientsIndex()
  const { byId: cases } = useCasesIndex()
  const issue = useIssueInvoice()
  const remove = useDeleteInvoice()
  const cancel = useCancelInvoice()
  const [cancelOpen, setCancelOpen] = useState(false)

  if (query.isPending || settings.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-[60vh] w-full" />
      </div>
    )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  if (settings.isError) return <ErrorState error={settings.error} />

  const inv = query.data
  const client = clients.get(inv.clientId)

  return (
    <>
      <div className="no-print">
        <PageHeader
          documentTitle={
            inv.number
              ? t(`فاتورة ${inv.number}`, `Invoice ${inv.number}`)
              : t('مسودة فاتورة', 'Draft invoice')
          }
          title={
            <span className="flex flex-wrap items-center gap-3">
              {inv.number ? (
                <span className="num">{inv.number}</span>
              ) : (
                t('مسودة فاتورة', 'Draft invoice')
              )}
              <StatusBadge status={inv.displayStatus} map={INVOICE_STATUS_MAP} />
            </span>
          }
          description={
            <button
              type="button"
              className="hover:underline"
              onClick={() => props.onOpenClient(inv.clientId)}
            >
              {client ? displayName(client) : ''}
            </button>
          }
          actions={
            <>
              {inv.status === 'draft' && (
                <>
                  <Button
                    disabled={issue.isPending}
                    onClick={() =>
                      issue.mutate(inv.id, {
                        onError: (e) =>
                          toast.error(t('تعذّر إصدار الفاتورة', "Couldn't issue the invoice"), {
                            description: getErrorIssues(e).join(' — '),
                          }),
                      })
                    }
                  >
                    <CheckCircle2Icon />
                    {t('إصدار وترحيل', 'Issue and post')}
                  </Button>
                  <Button variant="outline" onClick={() => props.onEdit(inv.id)}>
                    <PencilIcon />
                    {t('تعديل', 'Edit')}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" className="text-destructive">
                        <Trash2Icon />
                        {t('حذف', 'Delete')}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t('حذف مسودة الفاتورة؟', 'Delete the draft invoice?')}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t(
                            'لم تُصدر الفاتورة بعد ولا يوجد لها قيد، لذلك يمكن حذفها نهائيًا.',
                            "The invoice hasn't been issued and has no entry yet, so it can be deleted permanently.",
                          )}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t('تراجع', 'Go back')}</AlertDialogCancel>
                        <AlertDialogAction
                          destructive
                          onClick={() => remove.mutate(inv.id, { onSuccess: props.onDeleted })}
                        >
                          {t('حذف', 'Delete')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              )}
              {inv.status === 'issued' && inv.balance > 0 && (
                <Button onClick={() => props.onRecordReceipt(inv.clientId, inv.id)}>
                  <HandCoinsIcon />
                  {t('تسجيل سند قبض', 'Record receipt voucher')}
                </Button>
              )}
              {inv.status === 'issued' && (
                <Button
                  variant="outline"
                  className="text-destructive"
                  disabled={inv.paid > 0}
                  title={
                    inv.paid > 0
                      ? t(
                          'ألغِ سندات القبض المرتبطة أولًا',
                          'Cancel the linked receipt vouchers first',
                        )
                      : undefined
                  }
                  onClick={() => setCancelOpen(true)}
                >
                  <BanIcon />
                  {t('إلغاء الفاتورة', 'Cancel invoice')}
                </Button>
              )}
              <PrintButton />
            </>
          }
        />

        <div className="mb-6 grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">{t('التحصيل', 'Collection')}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Figure
                label={t('إجمالي الفاتورة', 'Invoice total')}
                value={<Money value={inv.totals.total} />}
              />
              <Figure
                label={t('المسدد', 'Paid')}
                value={<Money value={inv.paid} tone="signed" />}
              />
              <Figure
                label={t('المتبقي', 'Balance due')}
                value={<Money value={inv.balance} className="font-semibold" />}
              />
              {inv.payments.length > 0 && (
                <ul className="space-y-1 text-sm sm:col-span-3">
                  {inv.payments.map((p) => (
                    <li
                      key={p.receiptId}
                      className="flex items-center justify-between rounded bg-muted/50 px-3 py-1.5"
                    >
                      <button
                        type="button"
                        className="num font-mono text-xs hover:underline"
                        onClick={() => props.onOpenReceipt(p.receiptId)}
                      >
                        {p.receiptNumber}
                      </button>
                      <DateText value={p.date} />
                      <Money value={p.amount} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('الروابط', 'Links')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {inv.quoteId && (
                <Button
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => props.onOpenQuote(inv.quoteId ?? '')}
                >
                  <FileSignatureIcon /> {t('عرض السعر الأصلي', 'Original quote')}
                </Button>
              )}
              {inv.journalEntryId && (
                <Button
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => props.onOpenEntry(inv.journalEntryId ?? '')}
                >
                  <BookOpenTextIcon /> {t('قيد الفاتورة', 'Invoice entry')}
                </Button>
              )}
              {inv.reversalEntryId && (
                <Button
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => props.onOpenEntry(inv.reversalEntryId ?? '')}
                >
                  <BookOpenTextIcon /> {t('قيد الإلغاء (عكسي)', 'Cancellation entry (reversal)')}
                </Button>
              )}
              {inv.cancelReason && (
                <p className="text-muted-foreground">
                  {t('سبب الإلغاء:', 'Reason for cancelling:')} {inv.cancelReason}
                </p>
              )}
              {!inv.quoteId && !inv.journalEntryId && (
                <p className="text-muted-foreground">
                  {t('لا يوجد قيد قبل الإصدار.', 'No entry before the invoice is issued.')}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <InvoiceDocument
        invoice={inv}
        firm={settings.data}
        client={client}
        kase={inv.caseId ? cases.get(inv.caseId) : undefined}
      />

      <CancelDocumentDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t(`إلغاء الفاتورة ${inv.number ?? ''}`, `Cancel invoice ${inv.number ?? ''}`)}
        description={t(
          'سيُرحّل قيد عكسي يلغي أثر الفاتورة على حساب الموكل والإيراد والضريبة. تبقى الفاتورة الملغاة محفوظة برقمها للمراجعة.',
          "A reversal entry will be posted to undo the invoice's effect on the client's account, revenue and VAT. The cancelled invoice stays on file under its number for audit.",
        )}
        minDate={inv.date}
        onConfirm={(input) => cancel.mutateAsync({ id: inv.id, input })}
      />
    </>
  )
}

function Figure({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="text-lg">{value}</div>
    </div>
  )
}
