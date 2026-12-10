import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { BalanceSheetReport } from '@/features/reports'
import { BackToReports } from './-back-link'
import { isoDateParam } from './-search'

export const Route = createFileRoute('/reports/balance-sheet')({
  validateSearch: z.object({ asOf: isoDateParam }),
  component: BalanceSheetPage,
})

function BalanceSheetPage() {
  const { asOf } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <BackToReports />
      <BalanceSheetReport
        {...(asOf ? { asOf } : {})}
        onChange={(next) => void navigate({ search: { asOf: next }, replace: true })}
        onOpenAccount={(accountId, to) =>
          void navigate({ to: '/ledger', search: { accountId, to } })
        }
      />
    </>
  )
}
