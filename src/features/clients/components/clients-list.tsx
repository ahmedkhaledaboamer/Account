import { useMemo, useState } from 'react'
import {
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  PowerOffIcon,
  UserRoundIcon,
  UsersIcon,
} from 'lucide-react'
import {
  EmptyState,
  ErrorState,
  Money,
  SecondaryName,
  StatusBadge,
  statusOptions,
  type StatusMap,
} from '@/components/common'
import { createDataTableColumnHelper, DataTable, type TableSearch } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import type { ClientSummary } from '@/domain/accounting'
import { fils, sumBy } from '@/lib/money'
import type { Id } from '@/types'
import { useClients, useSetClientActive } from '../hooks/use-clients'
import { CLIENT_KIND_LABELS, type Client } from '../types'
import { ClientFormDialog, type ClientDialogState } from './client-form-dialog'
import { displayName, L, t } from '@/lib/i18n'

export interface ClientsListProps {
  /** Receivable / trust balances per client (provided by the journal feature). */
  summaries?: ReadonlyMap<Id, ClientSummary>
  summariesLoading?: boolean
  search: TableSearch
  onSearchChange: (next: TableSearch) => void
  onOpenClient: (id: Id) => void
}

type ActiveStatus = 'active' | 'inactive'
const ACTIVE_MAP = {
  active: { label: L('نشط', 'Active'), variant: 'success' },
  inactive: { label: L('موقوف', 'Inactive'), variant: 'outline' },
} satisfies StatusMap<ActiveStatus>

type Row = Client & { receivable: number; trust: number }

const col = createDataTableColumnHelper<Row>()

export function ClientsList({
  summaries,
  summariesLoading,
  search,
  onSearchChange,
  onOpenClient,
}: ClientsListProps) {
  const query = useClients()
  const setActive = useSetClientActive()
  const [dialog, setDialog] = useState<ClientDialogState>(null)

  const rows = useMemo<Row[] | undefined>(
    () =>
      query.data?.map((c) => ({
        ...c,
        receivable: summaries?.get(c.id)?.receivable ?? 0,
        trust: summaries?.get(c.id)?.trust ?? 0,
      })),
    [query.data, summaries],
  )

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor('code', {
          header: t('الكود', 'Code'),
          meta: { label: t('الكود', 'Code') },
          cell: (info) => <span className="num font-mono text-xs">{info.getValue()}</span>,
        }),
        col.accessor('name', {
          header: t('الموكل', 'Client'),
          meta: { label: t('الموكل', 'Client') },
          cell: ({ row }) => (
            <div className="min-w-0">
              <p className="truncate font-medium">{displayName(row.original)}</p>
              <p className="truncate text-xs text-muted-foreground empty:hidden">
                <SecondaryName entity={row.original} />
              </p>
            </div>
          ),
        }),
        col.accessor('kind', {
          header: t('النوع', 'Type'),
          filterFn: 'oneOf',
          meta: { label: t('النوع', 'Type'), type: 'status', searchable: false },
          cell: (info) => t(CLIENT_KIND_LABELS[info.getValue()]),
        }),
        col.accessor((c) => c.phone ?? '', {
          id: 'phone',
          header: t('الهاتف', 'Phone'),
          enableSorting: false,
          meta: { label: t('الهاتف', 'Phone') },
          cell: (info) => (
            <span dir="ltr" className="num">
              {info.getValue() || '—'}
            </span>
          ),
        }),
        col.accessor('receivable', {
          header: t('أتعاب مستحقة', 'Fees receivable'),
          meta: { label: t('أتعاب مستحقة', 'Fees receivable'), type: 'money', searchable: false },
          cell: (info) =>
            summariesLoading ? (
              <Skeleton className="ms-auto h-4 w-20" />
            ) : (
              <Money value={fils(info.getValue())} />
            ),
          footer: ({ table }) => (
            <Money
              value={sumBy(table.getFilteredRowModel().rows, (r) => fils(r.original.receivable))}
            />
          ),
        }),
        col.accessor('trust', {
          header: t('رصيد الأمانات', 'Trust balance'),
          meta: { label: t('رصيد الأمانات', 'Trust balance'), type: 'money', searchable: false },
          cell: (info) =>
            summariesLoading ? (
              <Skeleton className="ms-auto h-4 w-20" />
            ) : (
              <Money value={fils(info.getValue())} tone="trust" />
            ),
          footer: ({ table }) => (
            <Money
              value={sumBy(table.getFilteredRowModel().rows, (r) => fils(r.original.trust))}
              tone="trust"
            />
          ),
        }),
        col.accessor((c): ActiveStatus => (c.isActive ? 'active' : 'inactive'), {
          id: 'status',
          header: t('الحالة', 'Status'),
          filterFn: 'oneOf',
          meta: { label: t('الحالة', 'Status'), type: 'status', searchable: false },
          cell: (info) => <StatusBadge status={info.getValue()} map={ACTIVE_MAP} />,
        }),
        col.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('إجراءات', 'Actions')}</span>,
          meta: { type: 'actions', className: 'w-10' },
          cell: ({ row }) => {
            const c = row.original
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t(`إجراءات ${c.name}`, `Actions for ${c.nameEn || c.name}`)}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenuItem onSelect={() => onOpenClient(c.id)}>
                    <UserRoundIcon /> {t('ملف الموكل', 'Client profile')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setDialog({ mode: 'edit', client: c })}>
                    <PencilIcon /> {t('تعديل البيانات', 'Edit details')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setActive.mutate({ id: c.id, active: !c.isActive })}
                  >
                    {c.isActive ? <PowerOffIcon /> : <PowerIcon />}
                    {c.isActive
                      ? t('إيقاف الموكل', 'Deactivate client')
                      : t('إعادة تفعيل', 'Reactivate')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )
          },
        }),
      ]),
    [onOpenClient, setActive, summariesLoading],
  )

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />

  return (
    <>
      <DataTable
        caption={t('الموكلون', 'Clients')}
        columns={columns}
        data={rows}
        isLoading={query.isPending}
        getRowId={(c) => c.id}
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder={t('ابحث بالاسم أو الكود أو الهاتف…', 'Search name, code or phone…')}
        facetFilters={[
          {
            columnId: 'kind',
            title: t('النوع', 'Type'),
            options: Object.entries(CLIENT_KIND_LABELS).map(([value, label]) => ({ value, label })),
          },
          { columnId: 'status', title: t('الحالة', 'Status'), options: statusOptions(ACTIVE_MAP) },
        ]}
        onRowClick={(c) => onOpenClient(c.id)}
        rowClassName={(c) => (c.isActive ? undefined : 'opacity-60')}
        emptyState={
          <EmptyState
            icon={UsersIcon}
            title={t('لا يوجد موكلون بعد', 'No clients yet')}
            description={t(
              'أضف أول موكل لبدء فتح القضايا وتسجيل الأمانات والفواتير.',
              'Add your first client to start opening cases and recording trust money and invoices.',
            )}
            action={
              <Button onClick={() => setDialog({ mode: 'create' })}>
                <PlusIcon /> {t('موكل جديد', 'New client')}
              </Button>
            }
            className="border-0"
          />
        }
        toolbarActions={
          <Button size="sm" className="h-8" onClick={() => setDialog({ mode: 'create' })}>
            <PlusIcon />
            {t('موكل جديد', 'New client')}
          </Button>
        }
      />
      <ClientFormDialog
        state={dialog}
        onClose={() => setDialog(null)}
        onCreated={(c) => onOpenClient(c.id)}
      />
    </>
  )
}
