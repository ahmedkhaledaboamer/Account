import type * as React from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { ErrorState } from './error-state'

interface QueryStateProps<TData> {
  query: Pick<UseQueryResult<TData>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch'>
  /** Rendered while the first load is pending (use skeletons). */
  loading: React.ReactNode
  children: (data: TData) => React.ReactNode
  errorTitle?: string
}

/** Small helper to render pending / error / success states of a query consistently. */
export function QueryState<TData>({
  query,
  loading,
  children,
  errorTitle,
}: QueryStateProps<TData>) {
  if (query.isPending) return <>{loading}</>
  if (query.isError)
    return (
      <ErrorState title={errorTitle} error={query.error} onRetry={() => void query.refetch()} />
    )
  return <>{children(query.data as TData)}</>
}
