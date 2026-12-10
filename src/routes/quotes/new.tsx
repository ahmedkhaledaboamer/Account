import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { PageHeader } from '@/components/common'
import { QuoteForm } from '@/features/quotes'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/quotes/new')({
  validateSearch: z.object({
    clientId: z.string().optional().catch(undefined),
    caseId: z.string().optional().catch(undefined),
  }),
  component: NewQuotePage,
})

function NewQuotePage() {
  const { clientId, caseId } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <>
      <PageHeader
        title={t('عرض سعر جديد', 'New quote')}
        description={t(
          'الأتعاب وطريقة السداد (دفعات) ومدة صلاحية العرض.',
          'Fees, payment terms (installments) and how long the quote is valid.',
        )}
      />
      <QuoteForm
        defaults={{ ...(clientId ? { clientId } : {}), ...(caseId ? { caseId } : {}) }}
        onSaved={(q) => void navigate({ to: '/quotes/$quoteId', params: { quoteId: q.id } })}
        onCancel={() => window.history.back()}
      />
    </>
  )
}
