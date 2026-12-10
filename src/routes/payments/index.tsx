import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { PaymentsList } from '@/features/payments'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/payments/')({
  validateSearch: tableSearchSchema,
  component: PaymentsPage,
})

function PaymentsPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <PageHeader
        title={t('سندات الصرف', 'Payment vouchers')}
        description={t(
          'رسوم المحاكم (من الأمانة أو على حساب الموكل)، مصروفات المكتب، رد الأمانات، ومسحوبات الشركاء.',
          'Court fees (from trust or charged to the client), office expenses, trust refunds and partner drawings.',
        )}
      />
      <PaymentsList
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpen={(paymentId) => void navigate({ to: '/payments/$paymentId', params: { paymentId } })}
        onNew={() => void navigate({ to: '/payments/new' })}
      />
    </>
  )
}
