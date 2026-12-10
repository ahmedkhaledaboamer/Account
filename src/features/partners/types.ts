import type { DateRange } from '@/lib/dates'
import type { Fils } from '@/lib/money'
import type { ISODate, Id, Partner, PaymentMethod } from '@/types'

export type { Partner }

export interface PartnerInput {
  name: string
  nameEn?: string
  /** Profit share, 0–100 (decimals allowed, e.g. 33.33). */
  sharePercent: number
}

export interface PartnerUpdate extends PartnerInput {
  isActive: boolean
}

/** Cash a partner pays into the firm (credited to the partner's current account). */
export interface PartnerDepositInput {
  partnerId: Id
  date: ISODate
  amount: Fils
  /** Firm bank or cash account receiving the money. */
  accountId: Id
  method: PaymentMethod
  reference?: string
  memo?: string
}

export interface PartnerSummary extends Partner {
  accountCode: string
  accountName: string
  /** Current-account balance: positive = the firm owes the partner; negative = overdrawn. */
  balance: Fils
  /** Fiscal-year movements on the current account. */
  deposits: Fils
  drawings: Fils
  /** Partner's share of the fiscal year's net profit so far (not yet allocated). */
  profitShare: Fils
}

export interface PartnersOverview {
  fiscalYear: DateRange
  /** Net profit of the fiscal year to date (revenue − expenses). */
  netIncome: Fils
  /** Sum of active partners' shares — should be 100. */
  totalShare: number
  partners: PartnerSummary[]
}
