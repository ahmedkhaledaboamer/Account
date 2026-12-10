import { useMemo } from 'react'
import { PlusIcon, ReceiptIcon } from 'lucide-react'
import {
  DateText,
  EmptyState,
  ErrorState,
  Money,
  StatusBadge,
  statusOptions,
} from '@/components/common'
import { createDataTableColumnHelper, DataTable, type TableSearch } from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useClientsIndex } from '@/features/clients'
import { fils, sumBy } from '@/lib/money'
import { PAYMENT_METHOD_LABELS } from '@/lib/payment-methods'
import type { Id } from '@/types'
import { useReceipts } from '../hooks/use-receipts'
import { RECEIPT_PURPOSE_LABELS, RECEIPT_STATUS_MAP, type Receipt } from '../types'
import { t } from '@/lib/i18n'

export interface ReceiptsListProps {
  clientId?: Id
  search?: TableSearch
  onSearchChange?: (next: TableSearch) => void
  onOpen: (id: Id) => void
  onNew?: () => void
}

type Row = Receipt & { clientName: string }
const col = createDataTableColumnHelper<Row>()

export function ReceiptsList({
  clientId,
  search,
  onSearchChange,
  onOpen,
  onNew,
}: ReceiptsListProps) {
  const query = useReceipts(clientId)
  const { nameOf } = useClientsIndex()
  const rows = useMemo(
    () => query.data?.map((r) => ({ ...r, clientName: nameOf(r.clientId) })),
    [query.data, nameOf],
  )
  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('number', {
          header: t('رقم السند', 'Voucher no.'),
          meta: { label: t('رقم السند', 'Voucher no.') },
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
        col.accessor('purpose', {
          header: t('النوع', 'Type'),
          filterFn: 'oneOf',
          meta: { label: t('النوع', 'Type'), type: 'status', searchable: false },
          cell: (info) =>
            info.getValue() === 'trust' ? (
              <Badge variant="trust">{t(RECEIPT_PURPOSE_LABELS.trust)}</Badge>
            ) : (
              t(RECEIPT_PURPOSE_LABELS.fees)
            ),
        }),
        col.accessor('method', {
          header: t('الطريقة', 'Method'),
          meta: { label: t('الطريقة', 'Method'), searchable: false },
          cell: (info) => t(PAYMENT_METHOD_LABELS[info.getValue()]),
        }),
        col.accessor('amount', {
          header: t('المبلغ', 'Amount'),
          meta: { label: t('المبلغ', 'Amount'), type: 'money', searchable: false },
          cell: ({ row }) => (
            <Money
              value={row.original.amount}
              tone={row.original.purpose === 'trust' ? 'trust' : 'auto'}
            />
          ),
          footer: ({ table }) => (
            <Money
              value={fils(
                sumBy(
                  table.getFilteredRowModel().rows.filter((r) => r.original.status === 'posted'),
                  (r) => r.original.amount,
                ),
              )}
            />
          ),
        }),
        col.accessor('status', {
          header: t('الحالة', 'Status'),
          filterFn: 'oneOf',
          meta: { label: t('الحالة', 'Status'), type: 'status', searchable: false },
          cell: (info) => <StatusBadge status={info.getValue()} map={RECEIPT_STATUS_MAP} />,
        }),
      ]),
    [clientId],
  )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  return (
    <DataTable
      caption={t('سندات القبض', 'Receipt vouchers')}
      columns={columns}
      data={rows}
      isLoading={query.isPending}
      getRowId={(r) => r.id}
      {...(search && onSearchChange ? { search, onSearchChange } : {})}
      searchPlaceholder={t('ابحث برقم السند أو الموكل…', 'Search number or client…')}
      facetFilters={[
        {
          columnId: 'purpose',
          title: t('النوع', 'Type'),
          options: [
            { value: 'fees', label: RECEIPT_PURPOSE_LABELS.fees },
            { value: 'trust', label: RECEIPT_PURPOSE_LABELS.trust },
          ],
        },
        {
          columnId: 'status',
          title: t('الحالة', 'Status'),
          options: statusOptions(RECEIPT_STATUS_MAP),
        },
      ]}
      onRowClick={(r) => onOpen(r.id)}
      rowClassName={(r) => (r.status === 'cancelled' ? 'opacity-60' : undefined)}
      emptyState={
        <EmptyState
          icon={ReceiptIcon}
          title={t('لا توجد سندات قبض', 'No receipt vouchers')}
          description={t(
            'سجّل ما يستلمه المكتب من الموكلين — سداد أتعاب أو إيداع أمانة.',
            'Record what the firm receives from clients — fee payments or trust deposits.',
          )}
          action={
            onNew && (
              <Button onClick={onNew}>
                <PlusIcon /> {t('سند قبض جديد', 'New receipt voucher')}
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
            {t('سند قبض جديد', 'New receipt voucher')}
          </Button>
        )
      }
    />
  )
}
