import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PartnersOverview } from '@/features/partners'
import { displayName } from '@/lib/i18n'

export const Route = createFileRoute('/partners/')({
  component: PartnersPage,
})

function PartnersPage() {
  const navigate = useNavigate()
  return (
    <PartnersOverview
      onOpenLedger={(accountId) => void navigate({ to: '/ledger', search: { accountId } })}
      onDrawing={(p) =>
        void navigate({
          to: '/payments/new',
          search: { kind: 'partner_drawing', accountId: p.accountId, payee: displayName(p) },
        })
      }
    />
  )
}
