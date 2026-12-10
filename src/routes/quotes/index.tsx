import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { QuotesList } from '@/features/quotes'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/quotes/')({
  validateSearch: tableSearchSchema,
  component: QuotesPage,
})

function QuotesPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <PageHeader
        title={t('عروض الأسعار', 'Quotes')}
        description={t(
          'عروض الأتعاب للموكلين قبل بدء القضية؛ العرض المقبول يتحول إلى فاتورة بضغطة واحدة.',
          'Fee quotes for clients before a case starts; an accepted quote becomes an invoice with one click.',
        )}
      />
      <QuotesList
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpen={(quoteId) => void navigate({ to: '/quotes/$quoteId', params: { quoteId } })}
        onNew={() => void navigate({ to: '/quotes/new' })}
      />
    </>
  )
}
