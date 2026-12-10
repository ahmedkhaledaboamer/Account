import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { TrustReportView } from '@/features/reports'
import { BackToReports } from './-back-link'
import { rangeSearchSchema } from './-search'

export const Route = createFileRoute('/reports/trust')({
  validateSearch: rangeSearchSchema,
  component: TrustReportPage,
})

function TrustReportPage() {
  const { from, to } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <BackToReports />
      <TrustReportView
        range={{ ...(from ? { from } : {}), ...(to ? { to } : {}) }}
        onChange={(next) => void navigate({ search: next, replace: true })}
        onOpenClient={(clientId) =>
          void navigate({
            to: '/clients/$clientId',
            params: { clientId },
            search: { tab: 'trust' },
          })
        }
      />
    </>
  )
}
