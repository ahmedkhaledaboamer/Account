import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage } from '@/lib/errors'
import { t } from '@/lib/i18n'

/**
 * Per-mutation UI behavior is declared via `meta` so feature hooks stay declarative:
 *   useMutation({ mutationFn, meta: { successMessage: 'تم حفظ الفاتورة' } })
 */
declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      successMessage?: string
      errorMessage?: string
      /** Set when the component shows the error itself (e.g. inline in a form). */
      suppressErrorToast?: boolean
    }
    queryMeta: {
      errorMessage?: string
    }
  }
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // Only toast background refetch failures; first-load errors render inline (ErrorState).
        if (query.state.data !== undefined) {
          toast.error(
            query.meta?.errorMessage ?? t('تعذّر تحديث البيانات', "Couldn't refresh the data"),
            {
              description: getErrorMessage(error),
            },
          )
        }
      },
    }),
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _context, mutation) => {
        const message = mutation.meta?.successMessage
        if (message) toast.success(message)
      },
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.suppressErrorToast) return
        toast.error(
          mutation.meta?.errorMessage ?? t('تعذّر تنفيذ العملية', "Couldn't complete the action"),
          {
            description: getErrorMessage(error),
          },
        )
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  })
}
