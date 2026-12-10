import { useMemo, useState } from 'react'
import { BriefcaseIcon, PlusIcon } from 'lucide-react'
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
import { Skeleton } from '@/components/ui/skeleton'
import type { CaseFinancials } from '@/domain/accounting'
import { useClientsIndex } from '@/features/clients'
import { fils } from '@/lib/money'
import type { Id } from '@/types'
import { useCases } from '../hooks/use-cases'
import {
  CASE_STAGE_LABELS,
  CASE_STATUS_MAP,
  CASE_TYPE_LABELS,
  toOptions,
  type Case,
} from '../types'
import { CaseFormDialog, type CaseDialogState } from './case-form-dialog'
import { t } from '@/lib/i18n'

export interface CasesListProps {
  /** Only this client's cases (client profile tab) — hides the client column. */
  clientId?: Id
  financials?: ReadonlyMap<Id, CaseFinancials>
  financialsLoading?: boolean
  /** URL-synced search (cases page). Omit for local state (embedded). */
  search?: TableSearch
  onSearchChange?: (next: TableSearch) => void
  onOpenCase: (id: Id) => void
}

type Row = Case & { clientName: string; outstanding: number; profit: number }
const col = createDataTableColumnHelper<Row>()

export function CasesList({
  clientId,
  financials,
  financialsLoading,
  search,
  onSearchChange,
  onOpenCase,
}: CasesListProps) {
  const query = useCases(clientId)
  const { nameOf } = useClientsIndex()
  const [dialog, setDialog] = useState<CaseDialogState>(null)

  const rows = useMemo<Row[] | undefined>(
    () =>
      query.data?.map((k) => ({
        ...k,
        clientName: nameOf(k.clientId),
        outstanding: financials?.get(k.id)?.outstanding ?? 0,
        profit: financials?.get(k.id)?.profit ?? 0,
      })),
    [query.data, financials, nameOf],
  )

  const columns = useMemo(() => {
    const money = (id: 'outstanding' | 'profit', header: string, tone: 'auto' | 'signed') =>
      col.accessor(id, {
        header,
        meta: { label: header, type: 'money', searchable: false },
        cell: (info) =>
          financialsLoading ? (
            <Skeleton className="ms-auto h-4 w-20" />
          ) : (
            <Money value={fils(info.getValue())} tone={tone} />
          ),
      })
    return col.columns([
      col.accessor('fileNo', {
        header: t('رقم الملف', 'File no.'),
        meta: { label: t('رقم الملف', 'File no.') },
        cell: (info) => <span className="num font-mono text-xs">{info.getValue()}</span>,
      }),
      col.accessor('title', {
        header: t('الموضوع', 'Subject'),
        meta: { label: t('الموضوع', 'Subject') },
        cell: ({ row }) => (
          <div className="max-w-64 min-w-40 whitespace-normal">
            <p className="font-medium">{row.original.title}</p>
            <p className="text-xs text-muted-foreground">
              {[
                row.original.courtCaseNo,
                row.original.opponent &&
                  t(`ضد ${row.original.opponent}`, `v. ${row.original.opponent}`),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        ),
      }),
      ...(clientId
        ? []
        : [
            col.accessor('clientName', {
              header: t('الموكل', 'Client'),
              meta: { label: t('الموكل', 'Client') },
            }),
          ]),
      col.accessor('type', {
        header: t('النوع والدرجة', 'Type & stage'),
        filterFn: 'oneOf',
        meta: { label: t('النوع والدرجة', 'Type & stage'), type: 'status', searchable: false },
        cell: ({ row }) => (
          <div>
            <p>{t(CASE_TYPE_LABELS[row.original.type])}</p>
            <p className="text-xs text-muted-foreground">
              {t(CASE_STAGE_LABELS[row.original.stage])}
            </p>
          </div>
        ),
      }),
      col.accessor('openedAt', {
        header: t('تاريخ الفتح', 'Opened'),
        meta: { label: t('تاريخ الفتح', 'Opening date'), type: 'date' },
        cell: (info) => <DateText value={info.getValue()} />,
      }),
      money('outstanding', t('أتعاب غير محصلة', 'Uncollected fees'), 'auto'),
      money('profit', t('الربحية', 'Profitability'), 'signed'),
      col.accessor('status', {
        header: t('الحالة', 'Status'),
        filterFn: 'oneOf',
        meta: { label: t('الحالة', 'Status'), type: 'status', searchable: false },
        cell: (info) => <StatusBadge status={info.getValue()} map={CASE_STATUS_MAP} />,
      }),
    ])
  }, [clientId, financialsLoading])

  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />

  const newButton = (size?: 'sm') => (
    <Button
      size={size}
      className={size ? 'h-8' : undefined}
      onClick={() => setDialog({ mode: 'create', clientId })}
    >
      <PlusIcon />
      {t('قضية جديدة', 'New case')}
    </Button>
  )

  return (
    <>
      <DataTable
        caption={t('القضايا', 'Cases')}
        columns={columns}
        data={rows}
        isLoading={query.isPending}
        getRowId={(k) => k.id}
        {...(search && onSearchChange ? { search, onSearchChange } : {})}
        searchPlaceholder={t(
          'ابحث برقم الملف أو الموضوع أو الخصم…',
          'Search file, subject or opponent…',
        )}
        defaultSort={[{ id: 'openedAt', desc: true }]}
        facetFilters={[
          {
            columnId: 'status',
            title: t('الحالة', 'Status'),
            options: statusOptions(CASE_STATUS_MAP),
          },
          { columnId: 'type', title: t('النوع', 'Type'), options: toOptions(CASE_TYPE_LABELS) },
        ]}
        onRowClick={(k) => onOpenCase(k.id)}
        emptyState={
          <EmptyState
            icon={BriefcaseIcon}
            title={
              clientId
                ? t('لا توجد قضايا لهذا الموكل', 'No cases for this client')
                : t('لا توجد قضايا بعد', 'No cases yet')
            }
            description={t(
              'افتح ملف قضية لربط الأتعاب والمصروفات والأمانات بها.',
              'Open a case file to link fees, expenses and trust money to it.',
            )}
            action={newButton()}
            className="border-0"
          />
        }
        toolbarActions={newButton('sm')}
      />
      <CaseFormDialog
        state={dialog}
        onClose={() => setDialog(null)}
        onCreated={(k) => onOpenCase(k.id)}
      />
    </>
  )
}
