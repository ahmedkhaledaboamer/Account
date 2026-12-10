import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { ErrorState, PageHeader } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { InvoiceForm, useInvoice } from '@/features/invoices'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/invoices/$invoiceId/edit')({
  component: EditInvoicePage,
})

function EditInvoicePage() {
  const { invoiceId } = Route.useParams()
  const navigate = useNavigate()
  const query = useInvoice(invoiceId)

  if (query.isPending) return <Skeleton className="h-96 w-full" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  // Issued invoices are immutable (corrections = cancel + reissue).
  if (query.data.status !== 'draft')
    return <Navigate to="/invoices/$invoiceId" params={{ invoiceId }} replace />

  const toView = () => void navigate({ to: '/invoices/$invoiceId', params: { invoiceId } })
  return (
    <>
      <PageHeader title={t('تعديل مسودة الفاتورة', 'Edit draft invoice')} />
      <InvoiceForm invoice={query.data} onSaved={toView} onCancel={toView} />
    </>
  )
}
