import type { ISODate } from '@/types'
import type {
  AgingReport,
  BalanceSheet,
  IncomeStatement,
  MonthlyPerformance,
  MonthlyPositions,
  ReportRange,
  TrustReport,
} from '../types'

/**
 * Financial reports, computed server-side from posted entries.
 * (ميزان المراجعة lives in the journal feature: GET /api/journal/trial-balance.)
 * Suggested REST mapping:
 *   incomeStatement  GET /api/reports/income-statement?from&to
 *   balanceSheet     GET /api/reports/balance-sheet?asOf
 *   aging            GET /api/reports/aging?asOf
 *   trust            GET /api/reports/trust?from&to
 *   monthly          GET /api/reports/monthly?months=6&asOf
 *   positions        GET /api/reports/positions?months=12&asOf
 */
export interface ReportsRepository {
  incomeStatement(range: ReportRange): Promise<IncomeStatement>
  balanceSheet(asOf: ISODate): Promise<BalanceSheet>
  aging(asOf: ISODate): Promise<AgingReport>
  trust(range: ReportRange): Promise<TrustReport>
  /** Revenue / expenses for the `months` calendar months ending with `asOf`'s month. */
  monthly(months: number, asOf: ISODate): Promise<MonthlyPerformance>
  /** Cash + bank, receivables and client trust at the end of each of the last `months` months. */
  positions(months: number, asOf: ISODate): Promise<MonthlyPositions>
}
