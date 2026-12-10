import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Fils } from '@/lib/money'
import type { Id } from '@/types'
import { journalRepository } from '../api'
import type {
  CaseFinancials,
  ClientSummary,
  DateRangeFilter,
  EntryListFilter,
  JournalEntryInput,
  ReverseEntryInput,
  StatementRequest,
} from '../types'
import { t } from '@/lib/i18n'

export const journalKeys = {
  all: ['journal'] as const,
  list: (filter: EntryListFilter = {}) => [...journalKeys.all, 'list', filter] as const,
  detail: (id: Id) => [...journalKeys.all, 'detail', id] as const,
  ledger: (accountId: Id, range: DateRangeFilter) =>
    [...journalKeys.all, 'ledger', accountId, range] as const,
  trialBalance: (range: DateRangeFilter, includeGroups: boolean) =>
    [...journalKeys.all, 'trial-balance', range, includeGroups] as const,
  balances: (range?: DateRangeFilter) => [...journalKeys.all, 'balances', range ?? {}] as const,
  statement: (request: StatementRequest) => [...journalKeys.all, 'statement', request] as const,
  clientSummaries: () => [...journalKeys.all, 'client-summaries'] as const,
  caseFinancials: () => [...journalKeys.all, 'case-financials'] as const,
}

export const journalListQueryOptions = (filter: EntryListFilter = {}) =>
  queryOptions({
    queryKey: journalKeys.list(filter),
    queryFn: () => journalRepository.list(filter),
  })

export const journalEntryQueryOptions = (id: Id) =>
  queryOptions({ queryKey: journalKeys.detail(id), queryFn: () => journalRepository.get(id) })

export function useJournalEntries(filter: EntryListFilter = {}) {
  return useQuery(journalListQueryOptions(filter))
}

export function useJournalEntry(id: Id) {
  return useQuery(journalEntryQueryOptions(id))
}

export function useLedger(accountId: Id | undefined, range: DateRangeFilter) {
  return useQuery({
    queryKey: journalKeys.ledger(accountId ?? '', range),
    queryFn: () => journalRepository.getLedger(accountId ?? '', range),
    enabled: !!accountId,
    placeholderData: keepPreviousData,
  })
}

export function useTrialBalance(range: DateRangeFilter, includeGroups = false) {
  return useQuery({
    queryKey: journalKeys.trialBalance(range, includeGroups),
    queryFn: () => journalRepository.getTrialBalance(range, { includeGroups }),
    placeholderData: keepPreviousData,
  })
}

/** Balances per account as a Map (for the chart of accounts, dashboard…). */
export function useAccountBalances(range?: DateRangeFilter) {
  const query = useQuery({
    queryKey: journalKeys.balances(range),
    queryFn: () => journalRepository.getBalances(range),
  })
  const balances = useMemo(
    () => (query.data ? new Map(Object.entries(query.data) as [Id, Fils][]) : undefined),
    [query.data],
  )
  return { ...query, balances }
}

/** Client statement (كشف حساب) or trust ledger. */
export function useStatement(request: StatementRequest) {
  return useQuery({
    queryKey: journalKeys.statement(request),
    queryFn: () => journalRepository.getStatement(request),
    enabled: !!(request.clientId ?? request.caseId),
    placeholderData: keepPreviousData,
  })
}

function toMap<T>(record: Record<Id, T> | undefined): ReadonlyMap<Id, T> | undefined {
  return record ? new Map(Object.entries(record)) : undefined
}

/** Receivable and trust balance per client (Map). */
export function useClientSummaries() {
  const query = useQuery({
    queryKey: journalKeys.clientSummaries(),
    queryFn: () => journalRepository.getClientSummaries(),
  })
  const summaries = useMemo(() => toMap<ClientSummary>(query.data), [query.data])
  return { ...query, summaries }
}

/** Fees / expenses / profit / trust usage per case (Map). */
export function useCaseFinancials() {
  const query = useQuery({
    queryKey: journalKeys.caseFinancials(),
    queryFn: () => journalRepository.getCaseFinancials(),
  })
  const financials = useMemo(() => toMap<CaseFinancials>(query.data), [query.data])
  return { ...query, financials }
}

/** Any journal change can affect every derived book → invalidate the whole namespace. */
function useInvalidateJournal() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: journalKeys.all })
}

export function useCreateDraft() {
  const invalidate = useInvalidateJournal()
  return useMutation({
    mutationFn: (input: JournalEntryInput) => journalRepository.createDraft(input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حفظ القيد كمسودة', 'Entry saved as a draft'),
      suppressErrorToast: true,
    },
  })
}

export function useUpdateDraft() {
  const invalidate = useInvalidateJournal()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: JournalEntryInput }) =>
      journalRepository.updateDraft(id, input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم حفظ المسودة', 'Draft saved'), suppressErrorToast: true },
  })
}

export function useCreateAndPost() {
  const invalidate = useInvalidateJournal()
  return useMutation({
    mutationFn: (input: JournalEntryInput) => journalRepository.createAndPost(input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم ترحيل القيد', 'Entry posted'), suppressErrorToast: true },
  })
}

export function usePostEntry() {
  const invalidate = useInvalidateJournal()
  return useMutation({
    mutationFn: (id: Id) => journalRepository.post(id),
    onSuccess: invalidate,
    meta: { successMessage: t('تم ترحيل القيد', 'Entry posted'), suppressErrorToast: true },
  })
}

export function useDeleteDraft() {
  const invalidate = useInvalidateJournal()
  return useMutation({
    mutationFn: (id: Id) => journalRepository.deleteDraft(id),
    onSuccess: invalidate,
    meta: { successMessage: t('تم حذف المسودة', 'Draft deleted') },
  })
}

export function useReverseEntry() {
  const invalidate = useInvalidateJournal()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: ReverseEntryInput }) =>
      journalRepository.reverse(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم إنشاء القيد العكسي', 'Reversal entry created'),
      suppressErrorToast: true,
    },
  })
}
