import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { CasesList } from '@/features/cases'
import { useCaseFinancials } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/cases/')({
  validateSearch: tableSearchSchema,
  component: CasesPage,
})

function CasesPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const { financials, isPending } = useCaseFinancials()
  return (
    <>
      <PageHeader
        title={t('القضايا', 'Cases')}
        description={t(
          'ملفات القضايا مع الأتعاب غير المحصلة وربحية كل قضية.',
          'Case files with uncollected fees and the profitability of each case.',
        )}
      />
      <CasesList
        financials={financials}
        financialsLoading={isPending}
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpenCase={(caseId) => void navigate({ to: '/cases/$caseId', params: { caseId } })}
      />
    </>
  )
}
