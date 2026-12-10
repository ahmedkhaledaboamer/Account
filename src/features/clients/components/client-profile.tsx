import { useState } from 'react'
import { MailIcon, PencilIcon, PhoneIcon, ReceiptTextIcon, ShieldCheckIcon } from 'lucide-react'
import { ErrorState, Money, PageHeader, SecondaryName } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ClientSummary } from '@/domain/accounting'
import type { Id } from '@/types'
import { useClient } from '../hooks/use-clients'
import { CLIENT_KIND_LABELS, CLIENT_PROFILE_TABS, type ClientProfileTab } from '../types'
import { ClientFormDialog, type ClientDialogState } from './client-form-dialog'
import { displayName, L, type LocalizedText, t } from '@/lib/i18n'

const TAB_LABELS: Record<ClientProfileTab, LocalizedText> = {
  cases: L('القضايا', 'Cases'),
  statement: L('كشف الحساب', 'Statement of account'),
  trust: L('سجل الأمانات', 'Trust ledger'),
  documents: L('المستندات والقيود', 'Documents & entries'),
}

export interface ClientProfileProps {
  clientId: Id
  summary?: ClientSummary
  summaryLoading?: boolean
  tab: ClientProfileTab
  onTabChange: (tab: ClientProfileTab) => void
  /** Tab bodies are composed by the route from other features. */
  tabs: Record<ClientProfileTab, React.ReactNode>
  /** Extra header actions (e.g. "إيداع أمانة"). */
  actions?: React.ReactNode
}

export function ClientProfile({
  clientId,
  summary,
  summaryLoading,
  tab,
  onTabChange,
  tabs,
  actions,
}: ClientProfileProps) {
  const query = useClient(clientId)
  const [dialog, setDialog] = useState<ClientDialogState>(null)

  if (query.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-72" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64" />
      </div>
    )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  const client = query.data

  return (
    <>
      <PageHeader
        eyebrow={<span className="num font-mono">{client.code}</span>}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {displayName(client)}
            <Badge variant="secondary">{t(CLIENT_KIND_LABELS[client.kind])}</Badge>
            {!client.isActive && <Badge variant="outline">{t('موقوف', 'Inactive')}</Badge>}
          </span>
        }
        description={
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <SecondaryName entity={client} />
            {client.phone && (
              <span className="inline-flex items-center gap-1">
                <PhoneIcon className="size-3.5" />
                <span dir="ltr" className="num">
                  {client.phone}
                </span>
              </span>
            )}
            {client.email && (
              <span className="inline-flex items-center gap-1">
                <MailIcon className="size-3.5" />
                <span dir="ltr">{client.email}</span>
              </span>
            )}
            {client.idNumber && <span className="num">{client.idNumber}</span>}
            {client.trn && <span className="num">TRN {client.trn}</span>}
          </span>
        }
        actions={
          <>
            {actions}
            <Button variant="outline" onClick={() => setDialog({ mode: 'edit', client })}>
              <PencilIcon />
              {t('تعديل', 'Edit')}
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <BalanceCard
          icon={ReceiptTextIcon}
          label={t('أتعاب مستحقة على الموكل', 'Fees owed by the client')}
          hint={t('أموال المكتب — من الفواتير غير المسددة', 'Firm money — from unpaid invoices')}
          value={summary?.receivable}
          loading={summaryLoading}
        />
        <BalanceCard
          icon={ShieldCheckIcon}
          label={t('رصيد الأمانات المحفوظة للموكل', 'Client trust balance held')}
          hint={t(
            'أموال الموكل — منفصلة تمامًا عن أموال المكتب',
            'Client money — kept fully separate from firm money',
          )}
          value={summary?.trust}
          loading={summaryLoading}
          trust
        />
      </div>

      <Tabs value={tab} onValueChange={(v) => onTabChange(v as ClientProfileTab)}>
        <TabsList className="no-print mb-4">
          {CLIENT_PROFILE_TABS.map((key) => (
            <TabsTrigger key={key} value={key}>
              {t(TAB_LABELS[key])}
            </TabsTrigger>
          ))}
        </TabsList>
        {CLIENT_PROFILE_TABS.map((key) => (
          <TabsContent key={key} value={key}>
            {tabs[key]}
          </TabsContent>
        ))}
      </Tabs>

      <ClientFormDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  )
}

function BalanceCard({
  icon: Icon,
  label,
  hint,
  value,
  loading,
  trust,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  hint: string
  value?: ClientSummary['trust']
  loading?: boolean
  trust?: boolean
}) {
  return (
    <Card className={trust ? 'border-trust/40 bg-trust/5' : undefined}>
      <CardContent className="flex items-start gap-3">
        <span
          className={
            trust
              ? 'rounded-md bg-trust/15 p-2 text-trust'
              : 'rounded-md bg-primary/10 p-2 text-primary'
          }
        >
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="h-7 w-32" />
          ) : (
            <Money
              value={value ?? (0 as ClientSummary['trust'])}
              tone={trust ? 'trust' : 'auto'}
              className="text-2xl font-semibold"
            />
          )}
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
      </CardContent>
    </Card>
  )
}
