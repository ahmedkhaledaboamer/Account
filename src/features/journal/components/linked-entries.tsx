import { useMemo } from 'react'
import { DateText, ErrorState, Money } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import { entryTotals } from '@/domain/accounting'
import type { Id } from '@/types'
import { useJournalEntries } from '../hooks/use-journal'
import { ENTRY_SOURCE_LABELS, type JournalEntry } from '../types'
import { EntryStatusBadge } from './entry-status-badge'
import { t } from '@/lib/i18n'

interface LinkedEntriesProps {
  clientId?: Id
  caseId?: Id
  onOpenEntry: (id: Id) => void
  caption: string
}

const col = createDataTableColumnHelper<JournalEntry>()

/**
 * Journal entries touching a client or case. Phase 4 documents (invoices,
 * receipts, vouchers) appear here through their auto-generated entries.
 */
export function LinkedEntries({ clientId, caseId, onOpenEntry, caption }: LinkedEntriesProps) {
  const query = useJournalEntries({
    ...(clientId ? { clientId } : {}),
    ...(caseId ? { caseId } : {}),
  })
  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('date', {
          header: t('التاريخ', 'Date'),
          meta: { label: t('التاريخ', 'Date'), type: 'date' },
          cell: (info) => <DateText value={info.getValue()} />,
        }),
        col.accessor((e) => e.number ?? '', {
          id: 'number',
          header: t('رقم القيد', 'Entry no.'),
          meta: { label: t('رقم القيد', 'Entry no.') },
          cell: (info) =>
            info.getValue() ? (
              <span className="num font-mono text-xs">{info.getValue()}</span>
            ) : (
              <span className="text-xs text-muted-foreground">{t('مسودة', 'Draft')}</span>
            ),
        }),
        col.accessor('memo', {
          header: t('البيان', 'Description'),
          meta: { label: t('البيان', 'Description') },
        }),
        col.accessor((e) => ENTRY_SOURCE_LABELS[e.source.type], {
          id: 'source',
          header: t('المستند', 'Document'),
          meta: { label: t('المستند', 'Document') },
          cell: ({ row, getValue }) => (
            <span>
              {t(getValue())}
              {row.original.source.number && (
                <span className="num ms-1 font-mono text-xs text-muted-foreground">
                  {row.original.source.number}
                </span>
              )}
            </span>
          ),
        }),
        col.accessor((e) => entryTotals(e.lines).debit, {
          id: 'amount',
          header: t('المبلغ', 'Amount'),
          meta: { label: t('المبلغ', 'Amount'), type: 'money' },
          cell: (info) => <Money value={info.getValue()} />,
        }),
        col.display({
          id: 'status',
          header: t('الحالة', 'Status'),
          cell: ({ row }) => <EntryStatusBadge entry={row.original} />,
        }),
      ]),
    [],
  )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  return (
    <DataTable
      caption={caption}
      columns={columns}
      data={query.data}
      isLoading={query.isPending}
      getRowId={(e) => e.id}
      searchPlaceholder={t('ابحث في البيان أو الرقم…', 'Search description or number…')}
      onRowClick={(e) => onOpenEntry(e.id)}
      emptyState={
        <p className="py-8 text-center text-sm text-muted-foreground">
          {t('لا توجد قيود مرتبطة بعد', 'No linked entries yet')}
        </p>
      }
    />
  )
}
