import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { InvoicesList } from '@/features/invoices'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/invoices/')({
  validateSearch: tableSearchSchema,
  component: InvoicesPage,
})

function InvoicesPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <PageHeader
        title={t('الفواتير', 'Invoices')}
        description={t(
          'فواتير الأتعاب الضريبية؛ الإصدار يمنح الرقم التسلسلي ويرحّل القيد تلقائيًا.',
          'Tax invoices for fees; issuing assigns the sequential number and posts the entry automatically.',
        )}
      />
      <InvoicesList
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpen={(invoiceId) => void navigate({ to: '/invoices/$invoiceId', params: { invoiceId } })}
        onNew={() => void navigate({ to: '/invoices/new' })}
      />
    </>
  )
}
