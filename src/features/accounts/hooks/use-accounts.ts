import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { buildAccountTree, flattenTree, indexAccounts } from '@/domain/accounting'
import type { Id } from '@/types'
import { accountsRepository } from '../api'
import type { CreateAccountInput, UpdateAccountInput } from '../types'
import { t } from '@/lib/i18n'

export const accountKeys = {
  all: ['accounts'] as const,
  list: () => [...accountKeys.all, 'list'] as const,
}

export const accountsQueryOptions = () =>
  queryOptions({
    queryKey: accountKeys.list(),
    queryFn: () => accountsRepository.list(),
    staleTime: 5 * 60_000, // chart of accounts changes rarely
  })

export function useAccounts() {
  return useQuery(accountsQueryOptions())
}

/** Accounts plus derived lookups (by id, flattened tree). */
export function useAccountsIndex() {
  const query = useAccounts()
  const derived = useMemo(() => {
    const accounts = query.data ?? []
    return {
      accounts,
      byId: indexAccounts(accounts),
      rows: flattenTree(buildAccountTree(accounts)),
    }
  }, [query.data])
  return { ...query, ...derived }
}

function useInvalidateAccounts() {
  const qc = useQueryClient()
  // Journal views display account names/codes, so refresh them too.
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: accountKeys.all }),
      qc.invalidateQueries({ queryKey: ['journal'] }),
    ])
}

export function useCreateAccount() {
  const invalidate = useInvalidateAccounts()
  return useMutation({
    mutationFn: (input: CreateAccountInput) => accountsRepository.create(input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم إضافة الحساب', 'Account added'), suppressErrorToast: true },
  })
}

export function useUpdateAccount() {
  const invalidate = useInvalidateAccounts()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: UpdateAccountInput }) =>
      accountsRepository.update(id, input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم حفظ التعديلات', 'Changes saved'), suppressErrorToast: true },
  })
}

export function useSetAccountActive() {
  const invalidate = useInvalidateAccounts()
  return useMutation({
    mutationFn: ({ id, active }: { id: Id; active: boolean }) =>
      accountsRepository.setActive(id, active),
    onSuccess: (_data, { active }) => invalidate().then(() => active),
    meta: { errorMessage: t('تعذّر تغيير حالة الحساب', "Couldn't change the account's status") },
  })
}
