import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { AgingReportView } from '@/features/reports'
import { BackToReports } from './-back-link'
import { isoDateParam } from './-search'

export const Route = createFileRoute('/reports/aging')({
  validateSearch: z.object({ asOf: isoDateParam }),
  component: AgingPage,
})

function AgingPage() {
  const { asOf } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <BackToReports />
      <AgingReportView
        {...(asOf ? { asOf } : {})}
        onChange={(next) => void navigate({ search: { asOf: next }, replace: true })}
        onOpenClient={(clientId) =>
          void navigate({
            to: '/clients/$clientId',
            params: { clientId },
            search: { tab: 'statement' },
          })
        }
      />
    </>
  )
}
