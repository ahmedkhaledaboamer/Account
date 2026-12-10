/**
 * Table view state that can live in the URL (type-safe via TanStack Router
 * `validateSearch`). Routes opt in with:
 *
 *   export const Route = createFileRoute('/invoices/')({ validateSearch: tableSearchSchema, ... })
 *   const search = Route.useSearch()
 *   const navigate = Route.useNavigate()
 *   <DataTable search={search} onSearchChange={(s) => navigate({ search: s, replace: true })} />
 */
import { z } from 'zod'
import type { ColumnFiltersState, SortingState } from '@tanstack/react-table'

export const DEFAULT_PAGE_SIZE = 20
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const

export const tableSearchSchema = z.object({
  /** Free-text search. */
  q: z.string().optional().catch(undefined),
  /** 1-based page number. */
  page: z.number().int().min(1).optional().catch(undefined),
  size: z.number().int().min(1).max(500).optional().catch(undefined),
  /** "column.asc" / "column.desc", comma separated for multi-sort. */
  sort: z.string().optional().catch(undefined),
  /** Faceted filters: column id → selected values. */
  filters: z.record(z.string(), z.array(z.string())).optional().catch(undefined),
})

export type TableSearch = z.infer<typeof tableSearchSchema>

export function sortingFromParam(sort: string | undefined): SortingState {
  if (!sort) return []
  return sort
    .split(',')
    .map((part) => {
      const [id, dir] = part.split('.')
      return id ? { id, desc: dir === 'desc' } : null
    })
    .filter((s): s is { id: string; desc: boolean } => s !== null)
}

export function sortingToParam(sorting: SortingState): string | undefined {
  if (sorting.length === 0) return undefined
  return sorting.map((s) => `${s.id}.${s.desc ? 'desc' : 'asc'}`).join(',')
}

export function filtersFromParam(filters: TableSearch['filters']): ColumnFiltersState {
  if (!filters) return []
  return Object.entries(filters)
    .filter(([, values]) => values.length > 0)
    .map(([id, value]) => ({ id, value }))
}

/** Only array-valued (faceted) filters are persisted in the URL. */
export function filtersToParam(filters: ColumnFiltersState): TableSearch['filters'] {
  const entries = filters.filter(
    (f): f is { id: string; value: string[] } =>
      Array.isArray(f.value) && f.value.length > 0 && f.value.every((v) => typeof v === 'string'),
  )
  if (entries.length === 0) return undefined
  return Object.fromEntries(entries.map((f) => [f.id, f.value]))
}

/** Drop undefined keys so URLs stay clean. */
export function compactSearch(search: TableSearch): TableSearch {
  return Object.fromEntries(
    Object.entries(search).filter(([, v]) => v !== undefined && v !== ''),
  ) as TableSearch
}
