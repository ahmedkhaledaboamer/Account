import { createFileRoute, Link } from '@tanstack/react-router'
import { forwardRef } from 'react'
import { DashboardView, type DashboardLinkProps } from '@/features/dashboard'
import { todayISO } from '@/lib/dates'

export const Route = createFileRoute('/')({
  component: DashboardPage,
})

function DashboardPage() {
  return <DashboardView today={todayISO()} LinkComponent={DashboardLink} />
}

const NEW_DOCUMENT_PATHS = {
  invoice: '/invoices/new',
  quote: '/quotes/new',
  receipt: '/receipts/new',
  payment: '/payments/new',
  journal: '/journal/new',
} as const

/** Maps dashboard targets to type-safe router links. */
const DashboardLink = forwardRef<HTMLAnchorElement, DashboardLinkProps>(function DashboardLink(
  { destination, ...props },
  ref,
) {
  switch (destination.kind) {
    case 'invoice':
      return (
        <Link
          ref={ref}
          {...props}
          to="/invoices/$invoiceId"
          params={{ invoiceId: destination.id }}
        />
      )
    case 'overdue-invoices':
      return (
        <Link
          ref={ref}
          {...props}
          to="/invoices"
          search={{ filters: { displayStatus: ['overdue'] } }}
        />
      )
    case 'entry':
      return (
        <Link ref={ref} {...props} to="/journal/$entryId" params={{ entryId: destination.id }} />
      )
    case 'journal':
      return <Link ref={ref} {...props} to="/journal" />
    case 'income-statement':
      return (
        <Link
          ref={ref}
          {...props}
          to="/reports/income-statement"
          search={{ from: destination.from, to: destination.to }}
        />
      )
    case 'balance-sheet':
      return <Link ref={ref} {...props} to="/reports/balance-sheet" />
    case 'aging':
      return <Link ref={ref} {...props} to="/reports/aging" />
    case 'trust':
      return <Link ref={ref} {...props} to="/trust" />
    case 'client':
      return (
        <Link
          ref={ref}
          {...props}
          to="/clients/$clientId"
          params={{ clientId: destination.id }}
          search={destination.tab ? { tab: destination.tab } : {}}
        />
      )
    case 'new':
      return <Link ref={ref} {...props} to={NEW_DOCUMENT_PATHS[destination.doc]} />
  }
})
