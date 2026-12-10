import { createFileRoute, Link } from '@tanstack/react-router'
import { ReportsIndex, type ReportKey } from '@/features/reports'

const PATHS = {
  'trial-balance': '/reports/trial-balance',
  'income-statement': '/reports/income-statement',
  'balance-sheet': '/reports/balance-sheet',
  'client-statement': '/reports/client-statement',
  aging: '/reports/aging',
  trust: '/reports/trust',
} as const satisfies Record<ReportKey, string>

export const Route = createFileRoute('/reports/')({
  component: ReportsPage,
})

function ReportsPage() {
  return (
    <ReportsIndex
      renderLink={(key, className, children) => (
        <Link to={PATHS[key]} className={className}>
          {children}
        </Link>
      )}
    />
  )
}
