import { useMemo } from 'react'
import { NotebookPenIcon, PlusIcon } from 'lucide-react'
import { DateText, EmptyState, ErrorState, Money, statusOptions } from '@/components/common'
import { createDataTableColumnHelper, DataTable, type TableSearch } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { displayStatus, entryTotals } from '@/domain/accounting'
import type { Id } from '@/types'
import { useJournalEntries } from '../hooks/use-journal'
import { ENTRY_SOURCE_LABELS, ENTRY_STATUS_MAP, type JournalEntry } from '../types'
import { EntryStatusBadge } from './entry-status-badge'
import { L, t } from '@/lib/i18n'

interface JournalListProps {
  search: TableSearch
  onSearchChange: (next: TableSearch) => void
  onOpenEntry: (id: Id) => void
  onNew: () => void
}

const col = createDataTableColumnHelper<JournalEntry>()
const columns = col.columns([
  col.accessor((e) => e.number ?? '', {
    id: 'number',
    header: () => t('رقم القيد', 'Entry no.'),
    meta: { label: L('رقم القيد', 'Entry no.') },
    cell: (info) =>
      info.getValue() ? (
        <span className="num font-mono text-xs">{info.getValue()}</span>
      ) : (
        <span className="text-xs text-muted-foreground">{t('مسودة', 'Draft')}</span>
      ),
  }),
  col.accessor('date', {
    header: () => t('التاريخ', 'Date'),
    meta: { label: L('التاريخ', 'Date'), type: 'date' },
    cell: (info) => <DateText value={info.getValue()} />,
  }),
  col.accessor('memo', {
    header: () => t('البيان', 'Description'),
    meta: { label: L('البيان', 'Description'), className: 'max-w-md truncate' },
  }),
  col.accessor((e) => e.source.type, {
    id: 'source',
    header: () => t('المصدر', 'Source'),
    filterFn: 'oneOf',
    meta: { label: L('المصدر', 'Source'), type: 'status' },
    cell: (info) => t(ENTRY_SOURCE_LABELS[info.getValue()]),
  }),
  col.accessor((e) => entryTotals(e.lines).debit, {
    id: 'amount',
    header: () => t('المبلغ', 'Amount'),
    meta: { label: L('المبلغ', 'Amount'), type: 'money' },
    cell: (info) => <Money value={info.getValue()} />,
  }),
  col.accessor((e) => displayStatus(e), {
    id: 'status',
    header: () => t('الحالة', 'Status'),
    filterFn: 'oneOf',
    meta: { label: L('الحالة', 'Status'), type: 'status', searchable: false },
    cell: (info) => <EntryStatusBadge entry={info.row.original} />,
  }),
])

const facetFilters = [
  { columnId: 'status', title: L('الحالة', 'Status'), options: statusOptions(ENTRY_STATUS_MAP) },
  {
    columnId: 'source',
    title: L('المصدر', 'Source'),
    options: Object.entries(ENTRY_SOURCE_LABELS).map(([value, label]) => ({ value, label })),
  },
]

export function JournalList({ search, onSearchChange, onOpenEntry, onNew }: JournalListProps) {
  const query = useJournalEntries()
  const data = useMemo(() => query.data, [query.data])
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />

  return (
    <DataTable
      caption={t('القيود اليومية', 'General journal')}
      columns={columns}
      data={data}
      isLoading={query.isPending}
      getRowId={(e) => e.id}
      search={search}
      onSearchChange={onSearchChange}
      searchPlaceholder={t('ابحث برقم القيد أو البيان…', 'Search number or description…')}
      facetFilters={facetFilters}
      onRowClick={(e) => onOpenEntry(e.id)}
      rowClassName={(e) => (e.status === 'draft' ? 'bg-warning/5' : undefined)}
      emptyState={
        <EmptyState
          icon={NotebookPenIcon}
          title={t('لا توجد قيود بعد', 'No entries yet')}
          description={t('ابدأ بإضافة القيد الافتتاحي.', 'Start by adding the opening entry.')}
          action={
            <Button onClick={onNew}>
              <PlusIcon /> {t('قيد جديد', 'New entry')}
            </Button>
          }
          className="border-0"
        />
      }
      toolbarActions={
        <Button size="sm" className="h-8" onClick={onNew}>
          <PlusIcon />
          {t('قيد جديد', 'New entry')}
        </Button>
      }
    />
  )
}
