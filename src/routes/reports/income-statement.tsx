import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { IncomeStatementReport } from '@/features/reports'
import { BackToReports } from './-back-link'
import { rangeSearchSchema } from './-search'

export const Route = createFileRoute('/reports/income-statement')({
  validateSearch: rangeSearchSchema,
  component: IncomeStatementPage,
})

function IncomeStatementPage() {
  const { from, to } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <BackToReports />
      <IncomeStatementReport
        range={{ ...(from ? { from } : {}), ...(to ? { to } : {}) }}
        onChange={(next) => void navigate({ search: next, replace: true })}
        onOpenAccount={(accountId, range) =>
          void navigate({ to: '/ledger', search: { accountId, ...range } })
        }
      />
    </>
  )
}
