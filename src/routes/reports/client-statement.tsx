import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { ClientStatementReport } from '@/features/reports'
import { BackToReports } from './-back-link'

export const Route = createFileRoute('/reports/client-statement')({
  validateSearch: z.object({
    clientId: z.string().optional().catch(undefined),
    kind: z.enum(['receivable', 'trust']).optional().catch(undefined),
  }),
  component: ClientStatementPage,
})

function ClientStatementPage() {
  const { clientId, kind } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <BackToReports />
      <ClientStatementReport
        {...(clientId ? { clientId } : {})}
        kind={kind ?? 'receivable'}
        onChange={(next) => void navigate({ search: next, replace: true })}
        onOpenEntry={(entryId) => void navigate({ to: '/journal/$entryId', params: { entryId } })}
      />
    </>
  )
}
