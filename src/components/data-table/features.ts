/**
 * Shared TanStack Table v9 feature registry for every table in the app.
 * Keep this module-scoped and stable (v9 requirement).
 */
import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnVisibilityFeature,
  constructFilterFn,
  createColumnHelper,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equals,
  filterFn_inNumberRange,
  globalFilteringFeature,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'
import { normalizeArabic } from '@/lib/format'
import { type Translatable } from '@/lib/i18n-text'

export interface DataTableColumnMeta {
  /** Human label (used in the column visibility menu and filter titles). */
  label?: Translatable
  /**
   * Drives alignment and search eligibility:
   * money/number align to the inline end and are excluded from text search.
   */
  type?: 'text' | 'money' | 'number' | 'date' | 'status' | 'actions'
  /** Force include/exclude from the global search box. */
  searchable?: boolean
  className?: string
  headerClassName?: string
}

/** Arabic-aware "contains": ignores hamza/taa-marbuta/diacritics, Arabic vs Latin digits. */
export const filterFn_arabicIncludes = constructFilterFn({
  filter: (dataValue: unknown, filterValue: string) =>
    normalizeArabic(String(dataValue ?? '')).includes(filterValue),
  resolveFilterValue: (value: unknown) => normalizeArabic(String(value ?? '')),
  autoRemove: (value: unknown) =>
    value === undefined || value === null || String(value).trim() === '',
})

/** Row value is one of the selected options (faceted multi-select filters). */
export const filterFn_oneOf = constructFilterFn({
  filter: (dataValue: unknown, filterValue: string[]) => filterValue.includes(String(dataValue)),
  autoRemove: (value: unknown) => !Array.isArray(value) || value.length === 0,
})

/** ISO date (yyyy-MM-dd) within an inclusive [from, to] range; either bound optional. */
export const filterFn_isoDateRange = constructFilterFn({
  filter: (dataValue: unknown, filterValue: { from?: string; to?: string }) => {
    if (typeof dataValue !== 'string') return false
    if (filterValue.from && dataValue < filterValue.from) return false
    if (filterValue.to && dataValue > filterValue.to) return false
    return true
  },
  autoRemove: (value: unknown) =>
    !value || typeof value !== 'object' || (!('from' in value) && !('to' in value)),
})

export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: {
    arabicIncludes: filterFn_arabicIncludes,
    oneOf: filterFn_oneOf,
    isoDateRange: filterFn_isoDateRange,
    equals: filterFn_equals,
    inNumberRange: filterFn_inNumberRange,
  },
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
    datetime: sortFn_datetime,
  },
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  columnVisibilityFeature,
  columnMeta: metaHelper<DataTableColumnMeta>(),
})

export type DataTableFeatures = typeof dataTableFeatures

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous accessor value types
export type DataTableColumnDef<TData extends RowData> = ColumnDef<DataTableFeatures, TData, any>

/**
 * Typed column helper bound to the app's table features:
 *   const col = createDataTableColumnHelper<Client>()
 *   const columns = col.columns([col.accessor('name', { header: 'الاسم' })])
 */
export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>()
}
