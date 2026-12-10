import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { PageHeader } from '@/components/common'
import { PAYMENT_KINDS } from '@/domain/accounting'
import { PaymentForm } from '@/features/payments'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/payments/new')({
  validateSearch: z.object({
    kind: z.enum(PAYMENT_KINDS).optional().catch(undefined),
    clientId: z.string().optional().catch(undefined),
    caseId: z.string().optional().catch(undefined),
    /** Pre-selected debit account (e.g. a partner's current account for drawings). */
    accountId: z.string().optional().catch(undefined),
    payee: z.string().max(150).optional().catch(undefined),
  }),
  component: NewPaymentPage,
})

function NewPaymentPage() {
  const { kind, clientId, caseId, accountId, payee } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title={t('سند صرف جديد', 'New payment voucher')} />
      <PaymentForm
        defaults={{
          ...(kind ? { kind } : {}),
          ...(clientId ? { clientId } : {}),
          ...(caseId ? { caseId } : {}),
          ...(accountId ? { debitAccountId: accountId } : {}),
          ...(payee ? { payee } : {}),
        }}
        onSaved={(p) => void navigate({ to: '/payments/$paymentId', params: { paymentId: p.id } })}
        onCancel={() => window.history.back()}
      />
    </>
  )
}
