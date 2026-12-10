import { useMemo } from 'react'
import { FileTextIcon, PlusIcon } from 'lucide-react'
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
import { useCasesIndex } from '@/features/cases'
import { useClientsIndex } from '@/features/clients'
import { sumBy } from '@/lib/money'
import type { Id } from '@/types'
import { useInvoices } from '../hooks/use-invoices'
import { INVOICE_STATUS_MAP, type InvoiceSummary } from '../types'
import { t } from '@/lib/i18n'

export interface InvoicesListProps {
  clientId?: Id
  caseId?: Id
  search?: TableSearch
  onSearchChange?: (next: TableSearch) => void
  onOpen: (id: Id) => void
  onNew?: () => void
}

type Row = InvoiceSummary & { clientName: string; caseLabel: string }
const col = createDataTableColumnHelper<Row>()

export function InvoicesList({
  clientId,
  caseId,
  search,
  onSearchChange,
  onOpen,
  onNew,
}: InvoicesListProps) {
  const query = useInvoices({ ...(clientId ? { clientId } : {}), ...(caseId ? { caseId } : {}) })
  const { nameOf } = useClientsIndex()
  const { byId: cases } = useCasesIndex()
  const rows = useMemo<Row[] | undefined>(
    () =>
      query.data?.map((i) => ({
        ...i,
        clientName: nameOf(i.clientId),
        caseLabel: i.caseId ? (cases.get(i.caseId)?.fileNo ?? '') : '',
      })),
    [query.data, nameOf, cases],
  )

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor((i) => i.number ?? '', {
          id: 'number',
          header: t('رقم الفاتورة', 'Invoice no.'),
          meta: { label: t('رقم الفاتورة', 'Invoice no.') },
          cell: (info) =>
            info.getValue() ? (
              <span className="num font-mono text-xs">{info.getValue()}</span>
            ) : (
              <span className="text-xs text-muted-foreground">{t('مسودة', 'Draft')}</span>
            ),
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
        col.accessor('caseLabel', {
          header: t('القضية', 'Case'),
          meta: { label: t('القضية', 'Case') },
          cell: (info) => <span className="num font-mono text-xs">{info.getValue() || '—'}</span>,
        }),
        col.accessor('dueDate', {
          header: t('الاستحقاق', 'Due'),
          meta: { label: t('الاستحقاق', 'Due'), type: 'date' },
          cell: (info) => <DateText value={info.getValue()} />,
        }),
        col.accessor((i) => i.totals.total, {
          id: 'total',
          header: t('الإجمالي', 'Total'),
          meta: { label: t('الإجمالي', 'Total'), type: 'money', searchable: false },
          cell: (info) => <Money value={info.getValue()} />,
          footer: ({ table }) => (
            <Money
              value={sumBy(
                table.getFilteredRowModel().rows.filter((r) => r.original.status === 'issued'),
                (r) => r.original.totals.total,
              )}
            />
          ),
        }),
        col.accessor('balance', {
          header: t('المتبقي', 'Balance due'),
          meta: { label: t('المتبقي', 'Balance due'), type: 'money', searchable: false },
          cell: ({ row }) =>
            row.original.status === 'issued' ? (
              <Money value={row.original.balance} />
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
          footer: ({ table }) => (
            <Money
              value={sumBy(
                table.getFilteredRowModel().rows.filter((r) => r.original.status === 'issued'),
                (r) => r.original.balance,
              )}
            />
          ),
        }),
        col.accessor('displayStatus', {
          header: t('الحالة', 'Status'),
          filterFn: 'oneOf',
          meta: { label: t('الحالة', 'Status'), type: 'status', searchable: false },
          cell: (info) => <StatusBadge status={info.getValue()} map={INVOICE_STATUS_MAP} />,
        }),
      ]),
    [clientId],
  )

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />

  return (
    <DataTable
      caption={t('الفواتير', 'Invoices')}
      columns={columns}
      data={rows}
      isLoading={query.isPending}
      getRowId={(i) => i.id}
      {...(search && onSearchChange ? { search, onSearchChange } : {})}
      searchPlaceholder={t('ابحث برقم الفاتورة أو الموكل…', 'Search number or client…')}
      facetFilters={[
        {
          columnId: 'displayStatus',
          title: t('الحالة', 'Status'),
          options: statusOptions(INVOICE_STATUS_MAP),
        },
      ]}
      onRowClick={(i) => onOpen(i.id)}
      rowClassName={(i) => (i.status === 'cancelled' ? 'opacity-60' : undefined)}
      emptyState={
        <EmptyState
          icon={FileTextIcon}
          title={t('لا توجد فواتير', 'No invoices')}
          description={t(
            'أنشئ فاتورة أتعاب، أو حوّل عرض سعر مقبولًا إلى فاتورة بضغطة واحدة.',
            'Create a fee invoice, or turn an accepted quote into an invoice with one click.',
          )}
          action={
            onNew && (
              <Button onClick={onNew}>
                <PlusIcon /> {t('فاتورة جديدة', 'New invoice')}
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
            {t('فاتورة جديدة', 'New invoice')}
          </Button>
        )
      }
    />
  )
}
