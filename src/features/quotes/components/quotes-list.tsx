import { useMemo } from 'react'
import { FileSignatureIcon, PlusIcon } from 'lucide-react'
import {
  DateText,
  EmptyState,
  ErrorState,
  Money,
  StatusBadge,
  statusOptions,
} from '@/components/common'
import { createDataTableColumnHelper, DataTable, type TableSearch } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { useClientsIndex } from '@/features/clients'
import type { Id } from '@/types'
import { useQuotes } from '../hooks/use-quotes'
import { QUOTE_STATUS_MAP, type QuoteSummary } from '../types'
import { t } from '@/lib/i18n'

export interface QuotesListProps {
  clientId?: Id
  search?: TableSearch
  onSearchChange?: (next: TableSearch) => void
  onOpen: (id: Id) => void
  onNew?: () => void
}

type Row = QuoteSummary & { clientName: string }
const col = createDataTableColumnHelper<Row>()

export function QuotesList({ clientId, search, onSearchChange, onOpen, onNew }: QuotesListProps) {
  const query = useQuotes(clientId)
  const { nameOf } = useClientsIndex()
  const rows = useMemo(
    () => query.data?.map((q) => ({ ...q, clientName: nameOf(q.clientId) })),
    [query.data, nameOf],
  )
  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('number', {
          header: t('رقم العرض', 'Quote no.'),
          meta: { label: t('رقم العرض', 'Quote no.') },
          cell: (info) => <span className="num font-mono text-xs">{info.getValue()}</span>,
        }),
        col.accessor('date', {
          header: t('التاريخ', 'Date'),
          meta: { label: t('التاريخ', 'Date'), type: 'date' },
          cell: (info) => <DateText value={info.getValue()} />,
        }),
        ...(clientId
          ? []
          : [
              col.accessor('clientName', {
                header: t('الموكل', 'Client'),
                meta: { label: t('الموكل', 'Client') },
              }),
            ]),
        col.accessor('title', {
          header: t('الموضوع', 'Subject'),
          meta: { label: t('الموضوع', 'Subject'), className: 'max-w-sm truncate' },
        }),
        col.accessor('validUntil', {
          header: t('صالح حتى', 'Valid until'),
          meta: { label: t('صالح حتى', 'Valid until'), type: 'date' },
          cell: (info) => <DateText value={info.getValue()} />,
        }),
        col.accessor((q) => q.totals.total, {
          id: 'total',
          header: t('الإجمالي', 'Total'),
          meta: { label: t('الإجمالي', 'Total'), type: 'money', searchable: false },
          cell: (info) => <Money value={info.getValue()} />,
        }),
        col.accessor('displayStatus', {
          header: t('الحالة', 'Status'),
          filterFn: 'oneOf',
          meta: { label: t('الحالة', 'Status'), type: 'status', searchable: false },
          cell: (info) => <StatusBadge status={info.getValue()} map={QUOTE_STATUS_MAP} />,
        }),
      ]),
    [clientId],
  )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  return (
    <DataTable
      caption={t('عروض الأسعار', 'Quotes')}
      columns={columns}
      data={rows}
      isLoading={query.isPending}
      getRowId={(q) => q.id}
      {...(search && onSearchChange ? { search, onSearchChange } : {})}
      searchPlaceholder={t(
        'ابحث برقم العرض أو الموكل أو الموضوع…',
        'Search number, client or subject…',
      )}
      facetFilters={[
        {
          columnId: 'displayStatus',
          title: t('الحالة', 'Status'),
          options: statusOptions(QUOTE_STATUS_MAP),
        },
      ]}
      onRowClick={(q) => onOpen(q.id)}
      emptyState={
        <EmptyState
          icon={FileSignatureIcon}
          title={t('لا توجد عروض أسعار', 'No quotes')}
          description={t(
            'أرسل للموكل عرض أتعاب قبل بدء القضية، ثم حوّله إلى فاتورة بضغطة عند القبول.',
            "Send the client a fee quote before the case starts, then turn it into an invoice with one click once it's accepted.",
          )}
          action={
            onNew && (
              <Button onClick={onNew}>
                <PlusIcon /> {t('عرض سعر جديد', 'New quote')}
              </Button>
            )
          }
          className="border-0"
        />
      }
      toolbarActions={
        onNew && (
          <Button size="sm" className="h-8" onClick={onNew}>
            <PlusIcon />
            {t('عرض سعر جديد', 'New quote')}
          </Button>
        )
      }
    />
  )
}
