import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Id } from '@/types'
import { clientsRepository } from '../api'
import type { Client, ClientInput } from '../types'
import { displayName, t } from '@/lib/i18n'

export const clientKeys = {
  all: ['clients'] as const,
  list: () => [...clientKeys.all, 'list'] as const,
  detail: (id: Id) => [...clientKeys.all, 'detail', id] as const,
}

export const clientsQueryOptions = () =>
  queryOptions({ queryKey: clientKeys.list(), queryFn: () => clientsRepository.list() })

export const clientQueryOptions = (id: Id) =>
  queryOptions({ queryKey: clientKeys.detail(id), queryFn: () => clientsRepository.get(id) })

export function useClients() {
  return useQuery(clientsQueryOptions())
}

export function useClient(id: Id) {
  return useQuery(clientQueryOptions(id))
}

/** Clients plus a lookup map and a name resolver (falls back to the id). */
export function useClientsIndex() {
  const query = useClients()
  const derived = useMemo(() => {
    const clients = query.data ?? []
    const byId = new Map<Id, Client>(clients.map((c) => [c.id, c]))
    return {
      clients,
      byId,
      nameOf: (id: Id) => {
        const client = byId.get(id)
        return client ? displayName(client) : id
      },
    }
  }, [query.data])
  return { ...query, ...derived }
}

function useInvalidateClients() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: clientKeys.all })
}

export function useCreateClient() {
  const invalidate = useInvalidateClients()
  return useMutation({
    mutationFn: (input: ClientInput) => clientsRepository.create(input),
    onSuccess: invalidate,
    meta: { successMessage: t('تم إضافة الموكل', 'Client added'), suppressErrorToast: true },
  })
}

export function useUpdateClient() {
  const invalidate = useInvalidateClients()
  return useMutation({
    mutationFn: ({ id, input }: { id: Id; input: ClientInput }) =>
      clientsRepository.update(id, input),
    onSuccess: invalidate,
    meta: {
      successMessage: t('تم حفظ بيانات الموكل', 'Client details saved'),
      suppressErrorToast: true,
    },
  })
}

export function useSetClientActive() {
  const invalidate = useInvalidateClients()
  return useMutation({
    mutationFn: ({ id, active }: { id: Id; active: boolean }) =>
      clientsRepository.setActive(id, active),
    onSuccess: invalidate,
    meta: { errorMessage: t('تعذّر تغيير حالة الموكل', "Couldn't change the client's status") },
  })
}
