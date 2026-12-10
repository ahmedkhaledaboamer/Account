import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { ReceiptsList } from '@/features/receipts'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/receipts/')({
  validateSearch: tableSearchSchema,
  component: ReceiptsPage,
})

function ReceiptsPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <PageHeader
        title={t('سندات القبض', 'Receipt vouchers')}
        description={t(
          'ما يستلمه المكتب من الموكلين: سداد أتعاب (يُخصص على الفواتير) أو إيداع أمانة في حساب منفصل.',
          'What the firm receives from clients: fee payments (allocated to invoices) or trust deposits into a separate account.',
        )}
      />
      <ReceiptsList
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpen={(receiptId) => void navigate({ to: '/receipts/$receiptId', params: { receiptId } })}
        onNew={() => void navigate({ to: '/receipts/new' })}
      />
    </>
  )
}
