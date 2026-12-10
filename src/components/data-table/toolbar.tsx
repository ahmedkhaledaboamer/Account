import * as React from 'react'
import type { RowData, Table } from '@tanstack/react-table'
import { SearchIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { DataTableFacetFilter } from './data-table'
import { DataTableFacetedFilter } from './faceted-filter'
import type { DataTableFeatures } from './features'
import { DataTableViewOptions } from './view-options'
import { t } from '@/lib/i18n'

interface DataTableToolbarProps<TData extends RowData> {
  table: Table<DataTableFeatures, TData>
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  facetFilters?: DataTableFacetFilter[]
  isFiltered: boolean
  onReset: () => void
  actions?: React.ReactNode
}

const SEARCH_DEBOUNCE_MS = 250

export function DataTableToolbar<TData extends RowData>({
  table,
  searchValue,
  onSearchChange,
  searchPlaceholder = t('بحث…', 'Search…'),
  facetFilters,
  isFiltered,
  onReset,
  actions,
}: DataTableToolbarProps<TData>) {
  // Local, debounced input so typing stays snappy even when state lives in the URL.
  const [draft, setDraft] = React.useState(searchValue)
  const lastSent = React.useRef(searchValue)
  React.useEffect(() => {
    if (searchValue !== lastSent.current) {
      lastSent.current = searchValue
      setDraft(searchValue)
    }
  }, [searchValue])

  const onSearchChangeRef = React.useRef(onSearchChange)
  React.useEffect(() => {
    onSearchChangeRef.current = onSearchChange
  })
  React.useEffect(() => {
    if (draft === lastSent.current) return
    const timer = setTimeout(() => {
      lastSent.current = draft
      onSearchChangeRef.current(draft)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [draft])

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <SearchIcon
            className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && draft) {
                e.preventDefault()
                setDraft('')
              }
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-8 ps-8"
          />
        </div>
        {facetFilters?.map((filter) => {
          const column = table.getColumn(filter.columnId)
          return column ? (
            <DataTableFacetedFilter
              key={filter.columnId}
              column={column}
              title={filter.title}
              options={filter.options}
            />
          ) : null
        })}
        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2"
            onClick={() => {
              setDraft('')
              lastSent.current = ''
              onReset()
            }}
          >
            {t('مسح', 'Clear')}
            <XIcon />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <DataTableViewOptions table={table} />
        {actions}
      </div>
    </div>
  )
}
