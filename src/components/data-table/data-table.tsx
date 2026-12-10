import * as React from 'react'
import {
  functionalUpdate,
  useTable,
  type Column,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type RowData,
  type SortingState,
  type TableFeatures,
  type Updater,
} from '@tanstack/react-table'
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, SearchXIcon } from 'lucide-react'
import { EmptyState } from '@/components/common/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { Option } from '@/types'
import { dataTableFeatures, type DataTableColumnDef, type DataTableColumnMeta } from './features'
import { DataTablePagination } from './pagination'
import { DataTableToolbar } from './toolbar'
import {
  compactSearch,
  DEFAULT_PAGE_SIZE,
  filtersFromParam,
  filtersToParam,
  sortingFromParam,
  sortingToParam,
  type TableSearch,
} from './url-state'
import { t, type Translatable } from '@/lib/i18n'

// Stable fallback so row models are not invalidated on every render (v9 rule).
const EMPTY_DATA: never[] = []
const SKELETON_ROWS = 6

export interface DataTableFacetFilter {
  columnId: string
  title: Translatable
  options: Option[]
}

export interface DataTableProps<TData extends RowData> {
  columns: DataTableColumnDef<TData>[]
  data: TData[] | undefined
  isLoading?: boolean
  getRowId?: (row: TData) => string
  /** Controlled view state (e.g. from URL search params). Omit for local state. */
  search?: TableSearch
  onSearchChange?: (next: TableSearch) => void
  /** Sort applied when the view has none. */
  defaultSort?: SortingState
  defaultPageSize?: number
  searchPlaceholder?: string
  facetFilters?: DataTableFacetFilter[]
  /** Extra controls rendered at the inline end of the toolbar (e.g. "New" button). */
  toolbarActions?: React.ReactNode
  /** Shown when there is no data at all (not when filters hide everything). */
  emptyState?: React.ReactNode
  onRowClick?: (row: TData) => void
  rowClassName?: (row: TData) => string | undefined
  /** Accessible table caption (visually hidden). */
  caption?: string
  hideToolbar?: boolean
  hidePagination?: boolean
  className?: string
}

function getMeta(column: { columnDef: { meta?: unknown } }): DataTableColumnMeta {
  return (column.columnDef.meta ?? {}) as DataTableColumnMeta
}

function alignClass(meta: DataTableColumnMeta): string {
  return meta.type === 'money' || meta.type === 'number' ? 'text-end' : ''
}

/** Global search eligibility: explicit meta wins; otherwise only text-like accessor columns. */
function canGlobalFilter<TF extends TableFeatures, TD extends RowData, TV>(
  column: Column<TF, TD, TV>,
): boolean {
  const meta = getMeta(column)
  if (meta.searchable !== undefined) return meta.searchable
  if (meta.type && meta.type !== 'text' && meta.type !== 'status') return false
  return typeof column.accessorFn === 'function'
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  isLoading = false,
  getRowId,
  search,
  onSearchChange,
  defaultSort,
  defaultPageSize = DEFAULT_PAGE_SIZE,
  searchPlaceholder,
  facetFilters,
  toolbarActions,
  emptyState,
  onRowClick,
  rowClassName,
  caption,
  hideToolbar = false,
  hidePagination = false,
  className,
}: DataTableProps<TData>) {
  // ---- View state: controlled (URL) or local, one code path ----------------
  const [localSearch, setLocalSearch] = React.useState<TableSearch>({})
  const view = search ?? localSearch
  const updateView = (patch: Partial<TableSearch>) => {
    const next = compactSearch({ ...view, ...patch })
    if (onSearchChange) onSearchChange(next)
    else setLocalSearch(next)
  }

  const sorting = React.useMemo<SortingState>(
    () => (view.sort ? sortingFromParam(view.sort) : (defaultSort ?? [])),
    [view.sort, defaultSort],
  )
  const columnFilters = React.useMemo<ColumnFiltersState>(
    () => filtersFromParam(view.filters),
    [view.filters],
  )
  const pagination = React.useMemo<PaginationState>(
    () => ({ pageIndex: (view.page ?? 1) - 1, pageSize: view.size ?? defaultPageSize }),
    [view.page, view.size, defaultPageSize],
  )
  const globalFilter = view.q ?? ''
  const [columnVisibility, setColumnVisibility] = React.useState<ColumnVisibilityState>({})

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data: data ?? EMPTY_DATA,
    ...(getRowId ? { getRowId: (row: TData) => getRowId(row) } : {}),
    state: { sorting, columnFilters, pagination, globalFilter, columnVisibility },
    onSortingChange: (updater: Updater<SortingState>) =>
      updateView({ sort: sortingToParam(functionalUpdate(updater, sorting)), page: undefined }),
    onColumnFiltersChange: (updater: Updater<ColumnFiltersState>) =>
      updateView({
        filters: filtersToParam(functionalUpdate(updater, columnFilters)),
        page: undefined,
      }),
    onPaginationChange: (updater: Updater<PaginationState>) => {
      const next = functionalUpdate(updater, pagination)
      updateView({
        page: next.pageIndex > 0 ? next.pageIndex + 1 : undefined,
        size: next.pageSize !== defaultPageSize ? next.pageSize : undefined,
      })
    },
    onGlobalFilterChange: (updater: Updater<string>) => {
      const next = functionalUpdate(updater, globalFilter)
      updateView({ q: next || undefined, page: undefined })
    },
    onColumnVisibilityChange: setColumnVisibility,
    globalFilterFn: 'arabicIncludes',
    getColumnCanGlobalFilter: canGlobalFilter,
    autoResetPageIndex: false, // we reset the page explicitly when filters change
    enableSortingRemoval: true,
  })

  const rows = table.getRowModel().rows
  const visibleColumnCount = table.getVisibleLeafColumns().length
  const hasData = (data?.length ?? 0) > 0
  const isFiltered = globalFilter !== '' || columnFilters.length > 0
  const hasFooter = table
    .getAllLeafColumns()
    .some((column) => column.columnDef.footer !== undefined)

  const handleRowActivate = (event: React.SyntheticEvent, row: TData) => {
    // Let interactive descendants (buttons, links, menus) handle their own events.
    if (
      (event.target as HTMLElement).closest(
        'button, a, input, [role="menuitem"], [role="checkbox"]',
      )
    ) {
      return
    }
    onRowClick?.(row)
  }

  return (
    <div className={cn('space-y-3', className)}>
      {!hideToolbar && (
        <DataTableToolbar
          table={table}
          searchValue={globalFilter}
          onSearchChange={(q) => table.setGlobalFilter(q)}
          searchPlaceholder={searchPlaceholder}
          facetFilters={facetFilters}
          isFiltered={isFiltered}
          onReset={() => updateView({ q: undefined, filters: undefined, page: undefined })}
          actions={toolbarActions}
        />
      )}

      <div className="overflow-hidden rounded-lg border bg-card">
        <Table aria-busy={isLoading || undefined}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const meta = getMeta(header.column)
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      aria-sort={
                        canSort
                          ? sorted === 'asc'
                            ? 'ascending'
                            : sorted === 'desc'
                              ? 'descending'
                              : 'none'
                          : undefined
                      }
                      className={cn(alignClass(meta), meta.headerClassName)}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-sm px-0.5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
                            sorted && 'text-foreground',
                          )}
                        >
                          <table.FlexRender header={header} />
                          {sorted === 'asc' ? (
                            <ArrowUpIcon className="size-3.5" aria-hidden="true" />
                          ) : sorted === 'desc' ? (
                            <ArrowDownIcon className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowUpDownIcon className="size-3.5 opacity-40" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <TableRow key={`skeleton-${i}`} className="hover:bg-transparent">
                  {Array.from({ length: visibleColumnCount }, (_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full max-w-40" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length > 0 ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? (e) => handleRowActivate(e, row.original) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === 'Enter') handleRowActivate(e, row.original)
                        }
                      : undefined
                  }
                  className={cn(
                    onRowClick &&
                      'cursor-pointer focus-visible:bg-muted/60 focus-visible:outline-none',
                    rowClassName?.(row.original),
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const meta = getMeta(cell.column)
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          alignClass(meta),
                          (meta.type === 'money' || meta.type === 'number') && 'num',
                          meta.className,
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={visibleColumnCount} className="p-4">
                  {hasData && isFiltered ? (
                    <EmptyState
                      icon={SearchXIcon}
                      title={t('لا توجد نتائج مطابقة', 'No matching results')}
                      description={t(
                        'جرّب تعديل البحث أو إزالة الفلاتر.',
                        'Try changing the search or clearing the filters.',
                      )}
                      className="border-0"
                    />
                  ) : (
                    (emptyState ?? (
                      <EmptyState
                        title={t('لا توجد بيانات بعد', 'No data yet')}
                        className="border-0"
                      />
                    ))
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>

          {hasFooter && !isLoading && rows.length > 0 && (
            <TableFooter>
              {table.getFooterGroups().map((footerGroup) => (
                <TableRow key={footerGroup.id} className="hover:bg-transparent">
                  {footerGroup.headers.map((header) => {
                    const meta = getMeta(header.column)
                    return (
                      <TableCell
                        key={header.id}
                        colSpan={header.colSpan}
                        className={cn(alignClass(meta), 'num font-semibold')}
                      >
                        {header.isPlaceholder ? null : <table.FlexRender footer={header} />}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableFooter>
          )}
        </Table>
      </div>

      {!hidePagination && !isLoading && hasData && <DataTablePagination table={table} />}
    </div>
  )
}
