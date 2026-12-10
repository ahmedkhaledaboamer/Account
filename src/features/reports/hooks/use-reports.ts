import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { journalKeys } from '@/features/journal'
import type { ISODate } from '@/types'
import { reportsRepository } from '../api'
import type { ReportRange } from '../types'

/**
 * Reports live under the journal namespace: every posting / cancellation
 * invalidates `journalKeys.all`, which refreshes all open reports too.
 */
export const reportKeys = {
  all: [...journalKeys.all, 'reports'] as const,
  incomeStatement: (range: ReportRange) => [...reportKeys.all, 'income-statement', range] as const,
  balanceSheet: (asOf: ISODate) => [...reportKeys.all, 'balance-sheet', asOf] as const,
  aging: (asOf: ISODate) => [...reportKeys.all, 'aging', asOf] as const,
  trust: (range: ReportRange) => [...reportKeys.all, 'trust', range] as const,
  monthly: (months: number, asOf: ISODate) => [...reportKeys.all, 'monthly', months, asOf] as const,
  positions: (months: number, asOf: ISODate) =>
    [...reportKeys.all, 'positions', months, asOf] as const,
}

export function useIncomeStatement(range: ReportRange) {
  return useQuery({
    queryKey: reportKeys.incomeStatement(range),
    queryFn: () => reportsRepository.incomeStatement(range),
    placeholderData: keepPreviousData,
  })
}

export function useBalanceSheet(asOf: ISODate) {
  return useQuery({
    queryKey: reportKeys.balanceSheet(asOf),
    queryFn: () => reportsRepository.balanceSheet(asOf),
    placeholderData: keepPreviousData,
  })
}

export function useAgingReport(asOf: ISODate) {
  return useQuery({
    queryKey: reportKeys.aging(asOf),
    queryFn: () => reportsRepository.aging(asOf),
    placeholderData: keepPreviousData,
  })
}

export function useTrustReport(range: ReportRange) {
  return useQuery({
    queryKey: reportKeys.trust(range),
    queryFn: () => reportsRepository.trust(range),
    placeholderData: keepPreviousData,
  })
}

export function useMonthlyPerformance(months: number, asOf: ISODate) {
  return useQuery({
    queryKey: reportKeys.monthly(months, asOf),
    queryFn: () => reportsRepository.monthly(months, asOf),
  })
}

export function useMonthlyPositions(months: number, asOf: ISODate) {
  return useQuery({
    queryKey: reportKeys.positions(months, asOf),
    queryFn: () => reportsRepository.positions(months, asOf),
  })
}
