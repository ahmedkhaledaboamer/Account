import {
  accountBalances,
  accountIdsUnderTag,
  ageReceivables,
  buildBalanceSheet,
  buildIncomeStatement,
  performanceByPeriod,
  positionsAt,
  subledgerMovements,
} from '@/domain/accounting'
import {
  endOfMonthISO,
  fiscalYearRange,
  startOfMonthISO,
  todayISO,
  toISODate,
  parseISODate,
} from '@/lib/dates'
import { fils, sumBy } from '@/lib/money'
import { read, simulate, type DbState } from '@/mocks'
import type { ReportsRepository } from './reports-repository'
import type { TrustReport } from '../types'

/** Sum of the balances of tagged control accounts (rolled-up, normal side). */
function tagTotal(db: DbState, tag: 'trust_bank' | 'trust_liability', asOf: string) {
  const balances = accountBalances(db.accounts, db.journalEntries, { range: { to: asOf } })
  return fils(
    sumBy(
      db.accounts.filter((a) => a.tag === tag),
      (a) => balances.get(a.id) ?? fils(0),
    ),
  )
}

/** The `months` calendar months ending with `asOf`'s month, oldest first. */
function lastMonths(months: number, asOf: string) {
  const end = parseISODate(startOfMonthISO(asOf))
  return Array.from({ length: months }, (_, i) => {
    const from = toISODate(new Date(end.getFullYear(), end.getMonth() - (months - 1 - i), 1))
    return { from, to: endOfMonthISO(from) }
  })
}

export function createMockReportsRepository(): ReportsRepository {
  return {
    incomeStatement: (range) =>
      simulate(() => read((db) => buildIncomeStatement(db.accounts, db.journalEntries, range))),

    balanceSheet: (asOf) =>
      simulate(() =>
        read((db) =>
          buildBalanceSheet(db.accounts, db.journalEntries, {
            asOf,
            fiscalYearStart: fiscalYearRange(asOf, db.settings.fiscalYearStartMonth).from,
          }),
        ),
      ),

    aging: (asOf) =>
      simulate(() =>
        read((db) => {
          const dueDates = new Map(db.invoices.map((i) => [i.id, i.dueDate]))
          return ageReceivables(db.journalEntries, {
            accountIds: accountIdsUnderTag(db.accounts, 'receivables'),
            asOf,
            dueDateOf: (e) =>
              e.source.type === 'invoice' && e.source.id ? dueDates.get(e.source.id) : undefined,
          })
        }),
      ),

    trust: (range) =>
      simulate(() =>
        read((db): TrustReport => {
          const asOf = range.to ?? todayISO()
          const movements = subledgerMovements(db.journalEntries, {
            accountIds: accountIdsUnderTag(db.accounts, 'trust_liability'),
            key: 'clientId',
            normalSide: 'credit',
            range,
          })
          const rows = [...movements.values()]
            .map((m) => ({ ...m, clientId: m.id }))
            .sort((a, b) => b.closing - a.closing)
          const totals = {
            opening: fils(sumBy(rows, (r) => r.opening)),
            increase: fils(sumBy(rows, (r) => r.increase)),
            decrease: fils(sumBy(rows, (r) => r.decrease)),
            closing: fils(sumBy(rows, (r) => r.closing)),
          }
          const bank = tagTotal(db, 'trust_bank', asOf)
          const liability = tagTotal(db, 'trust_liability', asOf)
          return {
            range,
            asOf,
            rows,
            totals,
            reconciliation: {
              bank,
              liability,
              clients: totals.closing,
              reconciled: bank === liability && liability === totals.closing,
            },
          }
        }),
      ),

    monthly: (months, asOf) =>
      simulate(() =>
        read((db) => performanceByPeriod(db.accounts, db.journalEntries, lastMonths(months, asOf))),
      ),

    positions: (months, asOf) =>
      simulate(() =>
        read((db) =>
          positionsAt(
            db.accounts,
            db.journalEntries,
            // the current month "ends" today
            lastMonths(months, asOf).map((p) => (p.to > asOf ? asOf : p.to)),
          ),
        ),
      ),
  }
}
