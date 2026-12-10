import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { LedgerView } from '@/features/journal'
import { isISODate } from '@/lib/dates'

const ledgerSearchSchema = z.object({
  accountId: z.string().optional().catch(undefined),
  from: z.string().refine(isISODate).optional().catch(undefined),
  to: z.string().refine(isISODate).optional().catch(undefined),
})

export const Route = createFileRoute('/ledger/')({
  validateSearch: ledgerSearchSchema,
  component: LedgerPage,
})

function LedgerPage() {
  const { accountId, from, to } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <LedgerView
      accountId={accountId}
      range={{ from, to }}
      onChange={(next) => void navigate({ search: next, replace: true })}
      onOpenEntry={(entryId) => void navigate({ to: '/journal/$entryId', params: { entryId } })}
    />
  )
}
