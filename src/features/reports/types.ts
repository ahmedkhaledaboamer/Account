import type {
  AgingBucket,
  AgingReport,
  BalanceSheet,
  IncomeStatement,
  PeriodPerformance,
  PeriodPosition,
  StatementLine,
  StatementSection,
  SubledgerMovement,
} from '@/domain/accounting'
import type { DateRange } from '@/lib/dates'
import type { Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type {
  AgingBucket,
  AgingReport,
  BalanceSheet,
  IncomeStatement,
  PeriodPerformance,
  PeriodPosition,
  StatementLine,
  StatementSection,
}

export interface ReportRange {
  from?: ISODate
  to?: ISODate
}

export interface TrustReportRow extends SubledgerMovement {
  clientId: Id
}

/** Trust funds per client for a period, with the three-way reconciliation at its end. */
export interface TrustReport {
  range: ReportRange
  asOf: ISODate
  rows: TrustReportRow[]
  totals: { opening: Fils; increase: Fils; decrease: Fils; closing: Fils }
  reconciliation: {
    /** Balance of the trust bank account(s). */
    bank: Fils
    /** Balance of أمانات الغير (trust liability). */
    liability: Fils
    /** Σ per-client trust balances. */
    clients: Fils
    reconciled: boolean
  }
}

export const AGING_LABELS: Record<AgingBucket, LocalizedText> = {
  current: L('غير مستحق بعد', 'Not yet due'),
  d1_30: L('1–30 يومًا', '1–30 days'),
  d31_60: L('31–60 يومًا', '31–60 days'),
  d61_90: L('61–90 يومًا', '61–90 days'),
  d90_plus: L('أكثر من 90 يومًا', 'Over 90 days'),
}

export type MonthlyPerformance = PeriodPerformance[]
/** Month-end balances, oldest first (the current month ends today). */
export type MonthlyPositions = PeriodPosition[]

/** Report screens, in the order shown on the reports index. */
export const REPORT_KEYS = [
  'trial-balance',
  'income-statement',
  'balance-sheet',
  'client-statement',
  'aging',
  'trust',
] as const
export type ReportKey = (typeof REPORT_KEYS)[number]
export type { DateRange }
