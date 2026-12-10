import type { ReactTable, RowData } from '@tanstack/react-table'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useFormat } from '@/lib/use-format'
import type { DataTableFeatures } from './features'
import { PAGE_SIZE_OPTIONS } from './url-state'
import { t } from '@/lib/i18n'

interface DataTablePaginationProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>
}

/**
 * RTL pagination: "previous" points right (→) and "next" points left (←),
 * matching reading direction.
 */
export function DataTablePagination<TData extends RowData>({
  table,
}: DataTablePaginationProps<TData>) {
  const f = useFormat()
  const { pageIndex, pageSize } = table.state.pagination
  const total = table.getRowCount()
  const pageCount = Math.max(table.getPageCount(), 1)
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <p aria-live="polite">
        {t('عرض', 'Showing')} {f.integer(from)}–{f.integer(to)} {t('من', 'of')} {f.integer(total)}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span id="page-size-label">{t('عدد الصفوف', 'Rows per page')}</span>
          <Select value={String(pageSize)} onValueChange={(v) => table.setPageSize(Number(v))}>
            <SelectTrigger size="sm" className="w-20" aria-labelledby="page-size-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {f.integer(size)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <span>
          {t('صفحة', 'Page')} {f.integer(pageIndex + 1)} {t('من', 'of')} {f.integer(pageCount)}
        </span>

        <nav className="flex items-center gap-1" aria-label={t('التنقل بين الصفحات', 'Pagination')}>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.firstPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label={t('الصفحة الأولى', 'First page')}
          >
            <ChevronsRightIcon className="ltr:rotate-180" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label={t('الصفحة السابقة', 'Previous page')}
          >
            <ChevronRightIcon className="ltr:rotate-180" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label={t('الصفحة التالية', 'Next page')}
          >
            <ChevronLeftIcon className="ltr:rotate-180" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.lastPage()}
            disabled={!table.getCanNextPage()}
            aria-label={t('الصفحة الأخيرة', 'Last page')}
          >
            <ChevronsLeftIcon className="ltr:rotate-180" />
          </Button>
        </nav>
      </div>
    </div>
  )
}
