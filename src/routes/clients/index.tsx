import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { ClientsList } from '@/features/clients'
import { useClientSummaries } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/clients/')({
  validateSearch: tableSearchSchema,
  component: ClientsPage,
})

function ClientsPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const { summaries, isPending } = useClientSummaries()
  return (
    <>
      <PageHeader
        title={t('الموكلون', 'Clients')}
        description={t(
          'بيانات الموكلين مع الأتعاب المستحقة عليهم ورصيد أماناتهم — كل منهما منفصل عن الآخر.',
          'Client details with the fees they owe and their trust balance — each kept separate from the other.',
        )}
      />
      <ClientsList
        summaries={summaries}
        summariesLoading={isPending}
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpenClient={(clientId) =>
          void navigate({ to: '/clients/$clientId', params: { clientId } })
        }
      />
    </>
  )
}
