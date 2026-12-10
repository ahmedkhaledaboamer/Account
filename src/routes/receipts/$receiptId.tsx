import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { ReceiptView } from '@/features/receipts'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/receipts/$receiptId')({
  component: ReceiptPage,
})

function ReceiptPage() {
  const { receiptId } = Route.useParams()
  const navigate = useNavigate()
  return (
    <>
      <Link
        to="/receipts"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('سندات القبض', 'Receipt vouchers')}
      </Link>
      <ReceiptView
        receiptId={receiptId}
        onOpenEntry={(entryId) => void navigate({ to: '/journal/$entryId', params: { entryId } })}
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
