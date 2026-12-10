import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { settingsRepository } from '../api'
import type { FirmSettings } from '../types'
import { t } from '@/lib/i18n'

export const settingsKeys = {
  all: ['settings'] as const,
  sequences: () => [...settingsKeys.all, 'sequences'] as const,
}

export const settingsQueryOptions = () =>
  queryOptions({
    queryKey: settingsKeys.all,
    queryFn: () => settingsRepository.get(),
    staleTime: Infinity,
  })

export function useFirmSettings() {
  return useQuery(settingsQueryOptions())
}

export function useSequences() {
  return useQuery({
    queryKey: settingsKeys.sequences(),
    queryFn: () => settingsRepository.sequences(),
  })
}

export function useUpdateSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (settings: FirmSettings) => settingsRepository.update(settings),
    onSuccess: async (data) => {
      qc.setQueryData(settingsKeys.all, data)
      // Fiscal year, VAT and numbering feed documents, reports and the dashboard.
      await qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== settingsKeys.all[0] })
    },
    meta: { successMessage: t('تم حفظ الإعدادات', 'Settings saved'), suppressErrorToast: true },
  })
}

/** Restores the demo data set (mock backend only) and refetches everything. */
export function useResetDemoData() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => settingsRepository.resetDemo(),
    onSuccess: () => qc.resetQueries(),
    meta: { successMessage: t('تمت استعادة البيانات التجريبية', 'Sample data restored') },
  })
}
