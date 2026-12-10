import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { PageHeader } from '@/components/common'
import { ReceiptForm } from '@/features/receipts'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/receipts/new')({
  validateSearch: z.object({
    clientId: z.string().optional().catch(undefined),
    invoiceId: z.string().optional().catch(undefined),
    purpose: z.enum(['fees', 'trust']).optional().catch(undefined),
  }),
  component: NewReceiptPage,
})

function NewReceiptPage() {
  const { clientId, invoiceId, purpose } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title={t('سند قبض جديد', 'New receipt voucher')} />
      <ReceiptForm
        defaults={{
          ...(clientId ? { clientId } : {}),
          ...(invoiceId ? { invoiceId } : {}),
          ...(purpose ? { purpose } : {}),
        }}
        onSaved={(r) => void navigate({ to: '/receipts/$receiptId', params: { receiptId: r.id } })}
        onCancel={() => window.history.back()}
      />
    </>
  )
}
