import { useState } from 'react'
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  BookOpenTextIcon,
  LandmarkIcon,
  PencilIcon,
  PlusIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { EmptyState, ErrorState, Money, PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { fils, sumBy } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { usePartnersOverview } from '../hooks/use-partners'
import type { PartnerSummary } from '../types'
import { PartnerDialogs, type PartnerDialogState } from './partner-dialogs'
import { displayName, t } from '@/lib/i18n'

export interface PartnersOverviewProps {
  onOpenLedger: (accountId: Id) => void
  /** Opens a payment voucher (partner drawing) for this partner's account. */
  onDrawing: (partner: PartnerSummary) => void
}

export function PartnersOverview({ onOpenLedger, onDrawing }: PartnersOverviewProps) {
  const query = usePartnersOverview()
  const f = useFormat()
  const [dialog, setDialog] = useState<PartnerDialogState>(null)

  const header = (
    <PageHeader
      title={t('جاري الشركاء', "Partners' current accounts")}
      description={t(
        'الحساب الجاري لكل شريك: الإيداعات والمسحوبات ونصيبه من أرباح السنة.',
        "Each partner's current account: deposits, drawings and their share of the year's profit.",
      )}
      actions={
        <Button onClick={() => setDialog({ mode: 'create' })}>
          <PlusIcon />
          {t('إضافة شريك', 'Add partner')}
        </Button>
      }
    />
  )
  if (query.isPending)
    return (
      <>
        {header}
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="mt-6 h-64" />
      </>
    )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  const data = query.data
  const active = data.partners.filter((p) => p.isActive)
  const totalBalance = fils(sumBy(data.partners, (p) => p.balance))

  return (
    <>
      {header}
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Stat
          label={t('صافي ربح السنة المالية حتى اليوم', 'Net profit for the fiscal year to date')}
          hint={`${f.date(data.fiscalYear.from)} — ${f.date(data.fiscalYear.to)}`}
        >
          <Money value={data.netIncome} tone="auto" />
        </Stat>
        <Stat
          label={t('أرصدة الحسابات الجارية', 'Current account balances')}
          hint={t(
            'موجب = مستحق للشركاء، سالب = مسحوبات زائدة',
            'Positive = owed to partners, negative = overdrawn',
          )}
        >
          <Money value={totalBalance} tone="auto" />
        </Stat>
        <Stat
          label={t('مجموع نسب الشركاء النشطين', "Total of active partners' shares")}
          hint={
            data.totalShare === 100
              ? t('موزعة بالكامل', 'Fully allocated')
              : t('يجب أن يساوي المجموع 100%', 'The total must equal 100%')
          }
          warn={data.totalShare !== 100}
        >
          <span className="num">{f.percent(data.totalShare, 2)}</span>
        </Stat>
      </div>

      {data.partners.length === 0 ? (
        <EmptyState
          icon={LandmarkIcon}
          title={t('لا يوجد شركاء', 'No partners')}
          description={t(
            'أضف الشركاء ونسبهم لمتابعة حساباتهم الجارية.',
            'Add the partners and their shares to track their current accounts.',
          )}
          action={
            <Button onClick={() => setDialog({ mode: 'create' })}>
              <PlusIcon /> {t('إضافة شريك', 'Add partner')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.partners.map((p) => (
            <Card key={p.id} className={cn(!p.isActive && 'opacity-70')}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                    {displayName(p)}
                    <Badge variant="secondary" className="num">
                      {f.percent(p.sharePercent, 2)}
                    </Badge>
                    {!p.isActive && <Badge variant="outline">{t('موقوف', 'Inactive')}</Badge>}
                  </CardTitle>
                  <p className="num text-xs text-muted-foreground">
                    {p.accountCode} — {p.accountName}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDialog({ mode: 'edit', partner: p })}
                >
                  <PencilIcon />
                  {t('تعديل', 'Edit')}
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
                  <Figure label={t('رصيد الحساب الجاري', 'Current account balance')}>
                    <Money value={p.balance} tone="auto" className="font-semibold" />
                    <span className="block text-xs text-muted-foreground">
                      {p.balance > 0
                        ? t('مستحق للشريك', 'Owed to the partner')
                        : p.balance < 0
                          ? t('مسحوب بالزيادة', 'Overdrawn')
                          : t('مسدد', 'Settled')}
                    </span>
                  </Figure>
                  <Figure label={t('إيداعات السنة', 'Deposits this year')}>
                    <Money value={p.deposits} />
                  </Figure>
                  <Figure label={t('مسحوبات السنة', 'Drawings this year')}>
                    <Money value={p.drawings} />
                  </Figure>
                  <Figure
                    label={t(
                      'نصيبه من ربح السنة (تقديري)',
                      "Share of this year's profit (estimate)",
                    )}
                  >
                    <Money value={p.profitShare} tone="auto" />
                  </Figure>
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!p.isActive}
                    onClick={() => setDialog({ mode: 'deposit', partner: p })}
                  >
                    <ArrowDownToLineIcon />
                    {t('إيداع', 'Deposit')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!p.isActive}
                    onClick={() => onDrawing(p)}
                  >
                    <ArrowUpFromLineIcon />
                    {t('سحب (سند صرف)', 'Drawing (payment voucher)')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onOpenLedger(p.accountId)}>
                    <BookOpenTextIcon />
                    {t('كشف الحساب', 'Statement of account')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {active.length > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">
          {t(
            'النصيب من الربح تقديري ولم يُرحّل بعد؛ يُوزَّع عند إقفال السنة المالية بقيد على جاري كل شريك.',
            "The profit share is an estimate and isn't posted yet; it's allocated at fiscal year-end with an entry to each partner's current account.",
          )}
        </p>
      )}
      <PartnerDialogs state={dialog} onClose={() => setDialog(null)} />
    </>
  )
}

function Stat({
  label,
  hint,
  warn,
  children,
}: {
  label: string
  hint: string
  warn?: boolean
  children: React.ReactNode
}) {
  return (
    <Card className={cn('py-4', warn && 'border-warning/60')}>
      <CardContent className="space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold">{children}</p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {warn && <TriangleAlertIcon className="size-3.5 text-warning" />}
          {hint}
        </p>
      </CardContent>
    </Card>
  )
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
