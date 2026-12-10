import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { PaymentView } from '@/features/payments'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/payments/$paymentId')({
  component: PaymentPage,
})

function PaymentPage() {
  const { paymentId } = Route.useParams()
  const navigate = useNavigate()
  return (
    <>
      <Link
        to="/payments"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('سندات الصرف', 'Payment vouchers')}
      </Link>
      <PaymentView
        paymentId={paymentId}
        onOpenEntry={(entryId) => void navigate({ to: '/journal/$entryId', params: { entryId } })}
        onOpenClient={(clientId) =>
          void navigate({ to: '/clients/$clientId', params: { clientId } })
        }
      />
    </>
  )
}
