import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { InvoiceView } from '@/features/invoices'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/invoices/$invoiceId/')({
  component: InvoicePage,
})

function InvoicePage() {
  const { invoiceId } = Route.useParams()
  const navigate = useNavigate()
  return (
    <>
      <Link
        to="/invoices"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('الفواتير', 'Invoices')}
      </Link>
      <InvoiceView
        invoiceId={invoiceId}
        onEdit={(id) =>
          void navigate({ to: '/invoices/$invoiceId/edit', params: { invoiceId: id } })
        }
        onDeleted={() => void navigate({ to: '/invoices' })}
        onOpenEntry={(entryId) => void navigate({ to: '/journal/$entryId', params: { entryId } })}
        onOpenQuote={(quoteId) => void navigate({ to: '/quotes/$quoteId', params: { quoteId } })}
        onOpenClient={(clientId) =>
          void navigate({ to: '/clients/$clientId', params: { clientId } })
        }
        onOpenReceipt={(receiptId) =>
          void navigate({ to: '/receipts/$receiptId', params: { receiptId } })
        }
        onRecordReceipt={(clientId, invoiceId) =>
          void navigate({ to: '/receipts/new', search: { clientId, invoiceId, purpose: 'fees' } })
        }
      />
    </>
  )
}
