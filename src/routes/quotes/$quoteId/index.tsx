import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { QuoteView } from '@/features/quotes'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/quotes/$quoteId/')({
  component: QuotePage,
})

function QuotePage() {
  const { quoteId } = Route.useParams()
  const navigate = useNavigate()
  return (
    <>
      <Link
        to="/quotes"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('عروض الأسعار', 'Quotes')}
      </Link>
      <QuoteView
        quoteId={quoteId}
        onEdit={(id) => void navigate({ to: '/quotes/$quoteId/edit', params: { quoteId: id } })}
        onDeleted={() => void navigate({ to: '/quotes' })}
        onOpenInvoice={(invoiceId) =>
          void navigate({ to: '/invoices/$invoiceId', params: { invoiceId } })
        }
        onOpenClient={(clientId) =>
          void navigate({ to: '/clients/$clientId', params: { clientId } })
        }
      />
    </>
  )
}
