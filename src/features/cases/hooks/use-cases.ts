import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Id } from '@/types'
import { casesRepository } from '../api'
import type { Case, CaseInput } from '../types'
import { t } from '@/lib/i18n'

export const caseKeys = {
  all: ['cases'] as const,
  list: (clientId?: Id) => [...caseKeys.all, 'list', clientId ?? 'all'] as const,
  detail: (id: Id) => [...caseKeys.all, 'detail', id] as const,
}

export const casesQueryOptions = (clientId?: Id) =>
  queryOptions({
    queryKey: caseKeys.list(clientId),
    queryFn: () => casesRepository.list(clientId ? { clientId } : {}),
  })

export const caseQueryOptions = (id: Id) =>
  queryOptions({ queryKey: caseKeys.detail(id), queryFn: () => casesRepository.get(id) })

export function useCases(clientId?: Id) {
  return useQuery(casesQueryOptions(clientId))
}

export function useCase(id: Id) {
  return useQuery(caseQueryOptions(id))
}

/** All cases with a lookup map and label resolver. */
export function useCasesIndex() {
  const query = useCases()
  const derived = useMemo(() => {
    const cases = query.data ?? []
    const byId = new Map<Id, Case>(cases.map((k) => [k.id, k]))
    return {
      cases,
      byId,
      labelOf: (id: Id) => (byId.get(id) ? `${byId.get(id)?.fileNo} — ${byId.get(id)?.title}` : id),
    }
  }, [query.data])
  return { ...query, ...derived }
}

function useInvalidateCases() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: caseKeys.all })
}

export function useCreateCase() {
  const invalidate = useInvalidateCases()
  return useMutation({
    mutationFn: (input: CaseInput) => casesRepository.create(input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم فتح ملف القضية', 'Case file opened'), suppressErrorToast: true },
  })
}

export function useUpdateCase() {
  const invalidate = useInvalidateCases()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: CaseInput }) => casesRepository.update(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حفظ بيانات القضية', 'Case details saved'),
      suppressErrorToast: true,
    },
  })
}
