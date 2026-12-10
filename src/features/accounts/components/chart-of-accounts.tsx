import { useMemo, useState } from 'react'
import {
  BookOpenTextIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  LockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  PowerOffIcon,
} from 'lucide-react'
import { ErrorState, Money } from '@/components/common'
import { createDataTableColumnHelper, DataTable, type TableSearch } from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { FlatAccountRow } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useAccountsIndex, useSetAccountActive } from '../hooks/use-accounts'
import { AccountFormDialog, type AccountDialogState } from './account-form-dialog'
import { AccountTypeBadge } from './account-type-badge'
import { displayName, t } from '@/lib/i18n'

export interface ChartOfAccountsProps {
  /** Normal-side balances per account (rolled up), provided by the journal feature. */
  balances?: ReadonlyMap<Id, Fils>
  balancesLoading?: boolean
  onOpenLedger?: (accountId: Id) => void
}

interface Row extends FlatAccountRow {
  expanded: boolean
}

const col = createDataTableColumnHelper<Row>()

export function ChartOfAccounts({ balances, balancesLoading, onOpenLedger }: ChartOfAccountsProps) {
  const { rows, isPending, isError, error, refetch } = useAccountsIndex()
  const setActive = useSetAccountActive()
  const [collapsed, setCollapsed] = useState<Set<Id>>(() => new Set())
  const [showInactive, setShowInactive] = useState(false)
  const [search, setSearch] = useState<TableSearch>({})
  const [dialog, setDialog] = useState<AccountDialogState>(null)

  const searching = !!search.q
  const visibleRows = useMemo<Row[]>(
    () =>
      rows
        .filter((r) => showInactive || r.account.isActive)
        .filter((r) => searching || !r.path.some((id) => collapsed.has(id)))
        .map((r) => ({ ...r, expanded: !collapsed.has(r.account.id) })),
    [rows, showInactive, searching, collapsed],
  )

  const toggle = (id: Id) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor((r) => r.account.code, {
          id: 'code',
          header: t('الكود', 'Code'),
          enableSorting: false,
          meta: { label: t('الكود', 'Code'), searchable: true },
          cell: ({ row }) => {
            const r = row.original
            return (
              <div
                className="flex items-center gap-1"
                style={{ paddingInlineStart: `${r.depth * 1.25}rem` }}
              >
                {r.hasChildren && !searching ? (
                  <button
                    type="button"
                    onClick={() => toggle(r.account.id)}
                    aria-expanded={r.expanded}
                    aria-label={
                      r.expanded
                        ? t(
                            `طي ${r.account.name}`,
                            `Collapse ${r.account.nameEn || r.account.name}`,
                          )
                        : t(
                            `توسيع ${r.account.name}`,
                            `Expand ${r.account.nameEn || r.account.name}`,
                          )
                    }
                    className="rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {r.expanded ? (
                      <ChevronDownIcon className="size-4" />
                    ) : (
                      <ChevronLeftIcon className="size-4 ltr:rotate-180" />
                    )}
                  </button>
                ) : (
                  <span className="inline-block w-5" />
                )}
                <span className={cn('num font-mono text-xs', r.account.isGroup && 'font-semibold')}>
                  {r.account.code}
                </span>
              </div>
            )
          },
        }),
        col.accessor((r) => displayName(r.account), {
          id: 'name',
          header: t('اسم الحساب', 'Account name'),
          enableSorting: false,
          meta: { label: t('اسم الحساب', 'Account name') },
          cell: ({ row }) => {
            const a = row.original.account
            return (
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    a.isGroup && 'font-semibold',
                    !a.isActive && 'text-muted-foreground line-through',
                  )}
                >
                  {displayName(a)}
                </span>
                {a.tag && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <LockIcon
                        className="size-3.5 text-muted-foreground"
                        aria-label={t('حساب أساسي', 'System account')}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      {t(
                        'حساب أساسي يعتمد عليه النظام — لا يمكن إيقافه',
                        "System account the app depends on — can't be deactivated",
                      )}
                    </TooltipContent>
                  </Tooltip>
                )}
                {(a.tag === 'trust_bank' || a.tag === 'trust_liability') && (
                  <Badge variant="trust">{t('أمانات', 'Trust')}</Badge>
                )}
              </div>
            )
          },
        }),
        col.accessor((r) => r.account.type, {
          id: 'type',
          header: t('النوع', 'Type'),
          enableSorting: false,
          meta: { label: t('النوع', 'Type'), type: 'status' },
          cell: ({ row }) =>
            row.original.depth === 0 ? <AccountTypeBadge type={row.original.account.type} /> : null,
        }),
        col.display({
          id: 'balance',
          header: t('الرصيد', 'Balance'),
          meta: { label: t('الرصيد', 'Balance'), type: 'money' },
          cell: ({ row }) => {
            if (balancesLoading) return <Skeleton className="ms-auto h-4 w-20" />
            const value = balances?.get(row.original.account.id)
            if (value === undefined) return <span className="text-muted-foreground">—</span>
            const trust =
              row.original.account.tag === 'trust_bank' ||
              row.original.account.tag === 'trust_liability'
            return (
              <Money
                value={value}
                tone={trust ? 'trust' : 'auto'}
                className={cn(row.original.account.isGroup && 'font-semibold')}
              />
            )
          },
        }),
        col.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('إجراءات', 'Actions')}</span>,
          meta: { type: 'actions', className: 'w-10' },
          cell: ({ row }) => {
            const a = row.original.account
            return (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t(`إجراءات ${a.name}`, `Actions for ${a.nameEn || a.name}`)}
                  >
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {a.isGroup && a.isActive && (
                    <DropdownMenuItem
                      onSelect={() => setDialog({ mode: 'create', parentId: a.id })}
                    >
                      <PlusIcon /> {t('إضافة حساب فرعي', 'Add sub-account')}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => setDialog({ mode: 'edit', account: a })}>
                    <PencilIcon /> {t('تعديل', 'Edit')}
                  </DropdownMenuItem>
                  {onOpenLedger && (
                    <DropdownMenuItem onSelect={() => onOpenLedger(a.id)}>
                      <BookOpenTextIcon /> {t('دفتر الأستاذ', 'Ledger')}
                    </DropdownMenuItem>
                  )}
                  {a.parentId && !a.tag && (
                    <>
                      <DropdownMenuSeparator />
                      {a.isActive ? (
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setActive.mutate({ id: a.id, active: false })}
                        >
                          <PowerOffIcon /> {t('إيقاف الحساب', 'Deactivate account')}
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onSelect={() => setActive.mutate({ id: a.id, active: true })}
                        >
                          <PowerIcon /> {t('تفعيل الحساب', 'Activate account')}
                        </DropdownMenuItem>
                      )}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )
          },
        }),
      ]),
    // toggle/setDialog are stable enough; rebuild when display inputs change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [balances, balancesLoading, searching, onOpenLedger],
  )

  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />

  const groupIds = rows.filter((r) => r.hasChildren).map((r) => r.account.id)
  const allExpanded = collapsed.size === 0

  return (
    <>
      <DataTable
        caption={t('دليل الحسابات', 'Chart of accounts')}
        columns={columns}
        data={isPending ? undefined : visibleRows}
        isLoading={isPending}
        getRowId={(r) => r.account.id}
        search={search}
        onSearchChange={setSearch}
        defaultPageSize={1000}
        hidePagination
        searchPlaceholder={t('ابحث بالكود أو اسم الحساب…', 'Search code or account name…')}
        rowClassName={(r) => cn(r.depth === 0 && 'bg-muted/40')}
        toolbarActions={
          <>
            <div className="flex items-center gap-2 px-1">
              <Switch id="show-inactive" checked={showInactive} onCheckedChange={setShowInactive} />
              <Label htmlFor="show-inactive" className="text-sm font-normal">
                {t('الموقوفة', 'Inactive')}
              </Label>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => setCollapsed(allExpanded ? new Set(groupIds) : new Set())}
            >
              {allExpanded ? <ChevronsDownUpIcon /> : <ChevronsUpDownIcon />}
              {allExpanded ? t('طي الكل', 'Collapse all') : t('توسيع الكل', 'Expand all')}
            </Button>
            <Button size="sm" className="h-8" onClick={() => setDialog({ mode: 'create' })}>
              <PlusIcon />
              {t('حساب جديد', 'New account')}
            </Button>
          </>
        }
      />
      <AccountFormDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  )
}
