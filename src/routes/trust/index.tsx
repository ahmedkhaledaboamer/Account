import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { TrustOverview } from '@/features/trust'

export const Route = createFileRoute('/trust/')({
  component: TrustPage,
})

function TrustPage() {
  const navigate = useNavigate()
  return (
    <TrustOverview
      onOpenClient={(clientId) =>
        void navigate({ to: '/clients/$clientId', params: { clientId }, search: { tab: 'trust' } })
      }
    />
  )
}
