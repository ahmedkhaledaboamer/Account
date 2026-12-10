import type { ComponentPropsWithoutRef, ForwardRefExoticComponent, RefAttributes } from 'react'
import type { ISODate, Id } from '@/types'

export type NewDocumentKind = 'invoice' | 'quote' | 'receipt' | 'payment' | 'journal'

/**
 * Where a dashboard link points. The route maps each destination to a URL, which keeps
 * this feature router-agnostic (like every other feature).
 */
export type DashboardTarget =
  | { kind: 'invoice'; id: Id }
  | { kind: 'overdue-invoices' }
  | { kind: 'entry'; id: Id }
  | { kind: 'journal' }
  | { kind: 'income-statement'; from: ISODate; to: ISODate }
  | { kind: 'balance-sheet' }
  | { kind: 'aging' }
  | { kind: 'trust' }
  | { kind: 'client'; id: Id; tab?: 'trust' | 'statement' }
  | { kind: 'new'; doc: NewDocumentKind }

export interface DashboardLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href'> {
  destination: DashboardTarget
}

/** Router link for a DashboardTarget. Must forward its ref (it is used inside menus). */
export type DashboardLinkComponent = ForwardRefExoticComponent<
  DashboardLinkProps & RefAttributes<HTMLAnchorElement>
>

/** Months of history behind the dashboard's trends (current month included). */
export const TREND_MONTHS = 12
