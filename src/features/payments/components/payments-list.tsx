import { useMemo } from 'react'
import { HandCoinsIcon, PlusIcon } from 'lucide-react'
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
import { PAYMENT_KINDS } from '@/domain/accounting'
import { useClientsIndex } from '@/features/clients'
import { fils, sumBy } from '@/lib/money'
import { PAYMENT_METHOD_LABELS } from '@/lib/payment-methods'
import type { Id } from '@/types'
import { usePayments } from '../hooks/use-payments'
import { PAYMENT_KIND_COPY, VOUCHER_STATUS_MAP, type PaymentVoucher } from '../types'
import { t } from '@/lib/i18n'

export interface PaymentsListProps {
  clientId?: Id
  search?: TableSearch
  onSearchChange?: (next: TableSearch) => void
  onOpen: (id: Id) => void
  onNew?: () => void
}

type Row = PaymentVoucher & { clientName: string }
const col = createDataTableColumnHelper<Row>()

export function PaymentsList({
  clientId,
  search,
  onSearchChange,
  onOpen,
  onNew,
}: PaymentsListProps) {
  const query = usePayments(clientId)
  const { nameOf } = useClientsIndex()
  const rows = useMemo(
    () => query.data?.map((p) => ({ ...p, clientName: p.clientId ? nameOf(p.clientId) : '' })),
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
        col.accessor('kind', {
          header: t('النوع', 'Type'),
          filterFn: 'oneOf',
          meta: { label: t('النوع', 'Type'), type: 'status', searchable: false },
          cell: (info) => {
            const copy = PAYMENT_KIND_COPY[info.getValue()]
            return copy.trust ? <Badge variant="trust">{t(copy.label)}</Badge> : t(copy.label)
          },
        }),
        col.accessor('payee', {
          header: t('المستفيد', 'Payee'),
          meta: { label: t('المستفيد', 'Payee') },
        }),
        ...(clientId
          ? []
          : [
              col.accessor('clientName', {
                header: t('الموكل', 'Client'),
                meta: { label: t('الموكل', 'Client') },
              }),
            ]),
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
              tone={PAYMENT_KIND_COPY[row.original.kind].trust ? 'trust' : 'auto'}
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
          cell: (info) => <StatusBadge status={info.getValue()} map={VOUCHER_STATUS_MAP} />,
        }),
      ]),
    [clientId],
  )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  return (
    <DataTable
      caption={t('سندات الصرف', 'Payment vouchers')}
      columns={columns}
      data={rows}
      isLoading={query.isPending}
      getRowId={(r) => r.id}
      {...(search && onSearchChange ? { search, onSearchChange } : {})}
      searchPlaceholder={t(
        'ابحث برقم السند أو المستفيد أو الموكل…',
        'Search number, payee or client…',
      )}
      facetFilters={[
        {
          columnId: 'kind',
          title: t('النوع', 'Type'),
          options: PAYMENT_KINDS.map((k) => ({ value: k, label: PAYMENT_KIND_COPY[k].label })),
        },
        {
          columnId: 'status',
          title: t('الحالة', 'Status'),
          options: statusOptions(VOUCHER_STATUS_MAP),
        },
      ]}
      onRowClick={(r) => onOpen(r.id)}
      rowClassName={(r) => (r.status === 'cancelled' ? 'opacity-60' : undefined)}
      emptyState={
        <EmptyState
          icon={HandCoinsIcon}
          title={t('لا توجد سندات صرف', 'No payment vouchers')}
          description={t(
            'سجّل رسوم المحاكم ومصروفات المكتب ورد الأمانات ومسحوبات الشركاء.',
            'Record court fees, office expenses, trust refunds and partner drawings.',
          )}
          action={
            onNew && (
              <Button onClick={onNew}>
                <PlusIcon /> {t('سند صرف جديد', 'New payment voucher')}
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
            {t('سند صرف جديد', 'New payment voucher')}
          </Button>
        )
      }
    />
  )
}
