import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { ErrorState, PageHeader } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { QuoteForm, useQuote } from '@/features/quotes'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/quotes/$quoteId/edit')({
  component: EditQuotePage,
})

function EditQuotePage() {
  const { quoteId } = Route.useParams()
  const navigate = useNavigate()
  const query = useQuote(quoteId)

  if (query.isPending) return <Skeleton className="h-96 w-full" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  const q = query.data
  // Accepted/rejected or already invoiced quotes are frozen.
  if (q.invoiceId || (q.status !== 'draft' && q.status !== 'sent'))
    return <Navigate to="/quotes/$quoteId" params={{ quoteId }} replace />

  const toView = () => void navigate({ to: '/quotes/$quoteId', params: { quoteId } })
  return (
    <>
      <PageHeader
        documentTitle={t(`تعديل عرض السعر ${q.number}`, `Edit quote ${q.number}`)}
        title={
          <>
            {t('تعديل عرض السعر', 'Edit quote')} <span className="num">{q.number}</span>
          </>
        }
      />
      <QuoteForm quote={q} onSaved={toView} onCancel={toView} />
    </>
  )
}
