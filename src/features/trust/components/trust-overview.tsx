import { useMemo, useState } from 'react'
import {
  ArrowDownToLineIcon,
  CheckCircle2Icon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { EmptyState, ErrorState, Money, PageHeader } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { TRUST_TRANSACTION_KINDS } from '@/domain/accounting'
import { useAccountsIndex } from '@/features/accounts'
import { useClientsIndex, type Client } from '@/features/clients'
import { useAccountBalances, useClientSummaries } from '@/features/journal'
import { fils, sumBy, type Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { TRUST_KIND_COPY } from '../types'
import { TrustTransactionDialog, type TrustDialogState } from './trust-transaction-dialog'
import { displayName, t } from '@/lib/i18n'

interface TrustOverviewProps {
  onOpenClient: (clientId: Id) => void
}

interface Row {
  client: Client
  balance: Fils
  receivable: Fils
}
const col = createDataTableColumnHelper<Row>()

export function TrustOverview({ onOpenClient }: TrustOverviewProps) {
  const { accounts } = useAccountsIndex()
  const clients = useClientsIndex()
  const summaries = useClientSummaries()
  const balances = useAccountBalances()
  const [dialog, setDialog] = useState<TrustDialogState>(null)

  // Tagged control accounts carry rolled-up balances (group or leaf).
  const totalOf = (tag: 'trust_liability' | 'trust_bank') =>
    fils(
      sumBy(
        accounts.filter((a) => a.tag === tag),
        (a) => balances.balances?.get(a.id) ?? fils(0),
      ),
    )
  const liability = totalOf('trust_liability')
  const bank = totalOf('trust_bank')
  const subledgerTotal = fils(sumBy([...(summaries.summaries?.values() ?? [])], (s) => s.trust))
  const reconciled = liability === bank && liability === subledgerTotal
  const loading = balances.isPending || summaries.isPending

  const rows = useMemo<Row[] | undefined>(() => {
    if (!summaries.summaries || clients.isPending) return undefined
    return clients.clients
      .map((client) => {
        const s = summaries.summaries?.get(client.id)
        return { client, balance: s?.trust ?? fils(0), receivable: s?.receivable ?? fils(0) }
      })
      .filter((r) => r.balance !== 0)
  }, [summaries.summaries, clients.clients, clients.isPending])

  const columns = useMemo(
    () =>
      col.columns([
        col.accessor((r) => r.client.code, {
          id: 'code',
          header: t('الكود', 'Code'),
          meta: { label: t('الكود', 'Code') },
          cell: (info) => <span className="num font-mono text-xs">{info.getValue()}</span>,
        }),
        col.accessor((r) => displayName(r.client), {
          id: 'name',
          header: t('الموكل', 'Client'),
          meta: { label: t('الموكل', 'Client') },
        }),
        col.accessor('receivable', {
          header: t('أتعاب مستحقة عليه', 'Fees owed'),
          meta: { label: t('أتعاب مستحقة', 'Fees receivable'), type: 'money', searchable: false },
          cell: (info) => <Money value={info.getValue()} />,
        }),
        col.accessor('balance', {
          header: t('رصيد الأمانة', 'Trust balance'),
          meta: { label: t('رصيد الأمانة', 'Trust balance'), type: 'money', searchable: false },
          cell: (info) => <Money value={info.getValue()} tone="trust" className="font-semibold" />,
          footer: ({ table }) => (
            <Money
              value={sumBy(table.getFilteredRowModel().rows, (r) => r.original.balance)}
              tone="trust"
              className="font-semibold"
            />
          ),
        }),
        col.display({
          id: 'actions',
          header: () => <span className="sr-only">{t('إجراءات', 'Actions')}</span>,
          meta: { type: 'actions', className: 'w-10' },
          cell: ({ row }) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t(
                    `حركات أمانة ${row.original.client.name}`,
                    `Trust movements for ${row.original.client.nameEn || row.original.client.name}`,
                  )}
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                {TRUST_TRANSACTION_KINDS.map((kind) => (
                  <DropdownMenuItem
                    key={kind}
                    disabled={kind === 'apply_to_fees' && row.original.receivable <= 0}
                    onSelect={() => setDialog({ kind, clientId: row.original.client.id })}
                  >
                    {t(TRUST_KIND_COPY[kind].label)}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => onOpenClient(row.original.client.id)}>
                  {t('سجل أمانات الموكل', 'Client trust ledger')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ),
        }),
      ]),
    [onOpenClient],
  )

  if (summaries.isError)
    return <ErrorState error={summaries.error} onRetry={() => void summaries.refetch()} />

  return (
    <>
      <PageHeader
        title={t('أمانات الموكلين', 'Client trust')}
        description={t(
          'أموال الموكلين المحفوظة لدى المكتب — حساب بنكي منفصل، ولا تُخلط أبدًا بأموال المكتب.',
          "Client money held by the firm — in a separate bank account, never mixed with the firm's money.",
        )}
        actions={
          <Button onClick={() => setDialog({ kind: 'deposit' })}>
            <ArrowDownToLineIcon />
            {t('إيداع أمانة', 'Trust deposit')}
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <Stat
          label={t('إجمالي أمانات الغير (التزام)', 'Total trust liability')}
          hint={t('ما يدين به المكتب للموكلين', 'What the firm owes its clients')}
          value={liability}
          loading={loading}
        />
        <Stat
          label={t('رصيد بنك الأمانات', 'Trust bank balance')}
          hint={t('النقد الفعلي في الحساب المنفصل', 'Actual cash in the separate account')}
          value={bank}
          loading={loading}
        />
        <Card
          className={cn(
            reconciled
              ? 'border-success/40 bg-success/5'
              : 'border-destructive/40 bg-destructive/5',
          )}
        >
          <CardContent className="flex items-start gap-3">
            {loading ? (
              <Skeleton className="h-14 w-full" />
            ) : reconciled ? (
              <>
                <CheckCircle2Icon className="mt-0.5 size-5 text-success" />
                <div>
                  <p className="font-medium">{t('الأمانات متطابقة', 'Trust reconciled')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'الالتزام = رصيد البنك = مجموع أرصدة الموكلين. لا توجد أموال موكلين مختلطة بأموال المكتب.',
                      'Liability = bank balance = sum of client balances. No client money is mixed with firm money.',
                    )}
                  </p>
                </div>
              </>
            ) : (
              <>
                <TriangleAlertIcon className="mt-0.5 size-5 text-destructive" />
                <div>
                  <p className="font-medium">
                    {t('فرق في مطابقة الأمانات', 'Trust reconciliation difference')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'الفرق بين الالتزام ورصيد البنك:',
                      'Difference between the liability and the bank balance:',
                    )}{' '}
                    <Money value={fils(liability - bank)} />
                    {t(
                      '. راجع القيود اليدوية على حسابات الأمانات.',
                      '. Check manual entries on the trust accounts.',
                    )}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <DataTable
        caption={t('أرصدة أمانات الموكلين', 'Client trust balances')}
        columns={columns}
        data={rows}
        isLoading={rows === undefined}
        getRowId={(r) => r.client.id}
        searchPlaceholder={t('ابحث باسم الموكل أو الكود…', 'Search client name or code…')}
        defaultSort={[{ id: 'balance', desc: true }]}
        onRowClick={(r) => onOpenClient(r.client.id)}
        emptyState={
          <EmptyState
            icon={ShieldCheckIcon}
            title={t('لا توجد أمانات محفوظة حاليًا', 'No trust money held at the moment')}
            description={t(
              'سجّل إيداع أمانة عند استلام مبلغ من موكل لمصروفات قضيته.',
              'Record a trust deposit when a client gives you money for their case expenses.',
            )}
            className="border-0"
          />
        }
      />

      <TrustTransactionDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  )
}

function Stat({
  label,
  hint,
  value,
  loading,
}: {
  label: string
  hint: string
  value: Fils
  loading: boolean
}) {
  return (
    <Card className="border-trust/40 bg-trust/5">
      <CardContent className="space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton className="h-8 w-36" />
        ) : (
          <Money value={value} tone="trust" className="text-2xl font-semibold" />
        )}
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  )
}
