import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { TrialBalanceReport } from '@/features/reports'
import { BackToReports } from './-back-link'
import { isoDateParam } from './-search'

export const Route = createFileRoute('/reports/trial-balance')({
  validateSearch: z.object({
    from: isoDateParam,
    to: isoDateParam,
    groups: z.boolean().optional().catch(undefined),
  }),
  component: TrialBalancePage,
})

function TrialBalancePage() {
  const { from, to, groups } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <BackToReports />
      <TrialBalanceReport
        range={{ ...(from ? { from } : {}), ...(to ? { to } : {}) }}
        includeGroups={groups ?? false}
        onChange={(next) => void navigate({ search: next, replace: true })}
        onOpenAccount={(accountId, range) =>
          void navigate({ to: '/ledger', search: { accountId, ...range } })
        }
      />
    </>
  )
}
