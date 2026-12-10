import type { LucideIcon } from 'lucide-react'
import type { Id } from '@/types'

/** Where a search result leads. The app maps each target to a route. */
export type SearchTarget =
  | { kind: 'path'; to: string }
  | { kind: 'client'; id: Id }
  | { kind: 'case'; id: Id }
  | { kind: 'invoice'; id: Id }
  | { kind: 'quote'; id: Id }
  | { kind: 'receipt'; id: Id }
  | { kind: 'payment'; id: Id }
  | { kind: 'entry'; id: Id }
  | { kind: 'account'; id: Id }

export type SearchGroup =
  | 'pages'
  | 'create'
  | 'clients'
  | 'cases'
  | 'invoices'
  | 'quotes'
  | 'receipts'
  | 'payments'
  | 'accounts'
  | 'entries'

/** One searchable thing: a record, a page or an action. */
export interface SearchDoc {
  key: string
  group: SearchGroup
  title: string
  subtitle?: string
  /** Matched but not shown (codes, phone numbers, English/Arabic names…). */
  keywords?: readonly string[]
  /** Short trailing text, e.g. a status or an amount. */
  meta?: string
  icon?: LucideIcon
  /** Client trust money: shown in the trust colour. */
  trust?: boolean
  target: SearchTarget
}
