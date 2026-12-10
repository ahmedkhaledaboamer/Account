import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { PageHeader } from '@/components/common'
import { InvoiceForm } from '@/features/invoices'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/invoices/new')({
  validateSearch: z.object({
    clientId: z.string().optional().catch(undefined),
    caseId: z.string().optional().catch(undefined),
  }),
  component: NewInvoicePage,
})

function NewInvoicePage() {
  const { clientId, caseId } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader
        title={t('فاتورة جديدة', 'New invoice')}
        description={t(
          'احفظها مسودة للمراجعة، أو أصدرها مباشرة ليُرحّل قيدها (مدين العملاء / دائن الإيرادات والضريبة).',
          'Save it as a draft for review, or issue it now to post its entry (debit receivables / credit revenue and VAT).',
        )}
      />
      <InvoiceForm
        defaults={{ ...(clientId ? { clientId } : {}), ...(caseId ? { caseId } : {}) }}
        onSaved={(inv) =>
          void navigate({ to: '/invoices/$invoiceId', params: { invoiceId: inv.id } })
        }
        onCancel={() => window.history.back()}
      />
    </>
  )
}
