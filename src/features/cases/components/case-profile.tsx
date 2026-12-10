import { useState } from 'react'
import { PencilIcon } from 'lucide-react'
import { DateText, ErrorState, Money, PageHeader, StatusBadge } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EMPTY_CASE_FINANCIALS, type CaseFinancials } from '@/domain/accounting'
import { useClientsIndex } from '@/features/clients'
import type { Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useCase } from '../hooks/use-cases'
import { CASE_STAGE_LABELS, CASE_STATUS_MAP, CASE_TYPE_LABELS } from '../types'
import { CaseFormDialog, type CaseDialogState } from './case-form-dialog'
import { t } from '@/lib/i18n'

export interface CaseProfileProps {
  caseId: Id
  financials?: CaseFinancials
  financialsLoading?: boolean
  onOpenClient: (clientId: Id) => void
  /** Movements table composed by the route (journal feature). */
  children?: React.ReactNode
  actions?: React.ReactNode
}

export function CaseProfile({
  caseId,
  financials,
  financialsLoading,
  onOpenClient,
  children,
  actions,
}: CaseProfileProps) {
  const query = useCase(caseId)
  const { nameOf } = useClientsIndex()
  const [dialog, setDialog] = useState<CaseDialogState>(null)

  if (query.isPending)
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-80" />
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    )
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  const k = query.data
  const f = financials ?? EMPTY_CASE_FINANCIALS

  return (
    <>
      <PageHeader
        eyebrow={<span className="num font-mono">{k.fileNo}</span>}
        title={
          <span className="flex flex-wrap items-center gap-2">
            {k.title}
            <StatusBadge status={k.status} map={CASE_STATUS_MAP} />
          </span>
        }
        description={
          <button
            type="button"
            className="hover:underline"
            onClick={() => onOpenClient(k.clientId)}
          >
            {t('الموكل:', 'Client:')} {nameOf(k.clientId)}
          </button>
        }
        actions={
          <>
            {actions}
            <Button variant="outline" onClick={() => setDialog({ mode: 'edit', case: k })}>
              <PencilIcon />
              {t('تعديل', 'Edit')}
            </Button>
          </>
        }
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">{t('بيانات الملف', 'Case details')}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <Item label={t('النوع', 'Type')}>{t(CASE_TYPE_LABELS[k.type])}</Item>
              <Item label={t('الدرجة', 'Stage')}>{t(CASE_STAGE_LABELS[k.stage])}</Item>
              <Item label={t('المحكمة', 'Court')}>{k.court ?? '—'}</Item>
              <Item label={t('رقم الدعوى', 'Case number')}>{k.courtCaseNo ?? '—'}</Item>
              <Item label={t('الخصم', 'Opponent')}>{k.opponent ?? '—'}</Item>
              <Item label={t('تاريخ الفتح', 'Opening date')}>
                <DateText value={k.openedAt} />
              </Item>
              {k.closedAt && (
                <Item label={t('تاريخ الإغلاق', 'Closing date')}>
                  <DateText value={k.closedAt} />
                </Item>
              )}
              <Item label={t('الأتعاب المتفق عليها', 'Agreed fees')}>
                {k.agreedFee ? <Money value={k.agreedFee} /> : '—'}
              </Item>
            </dl>
            {k.notes && (
              <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">{k.notes}</p>
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {t('ربحية القضية (أموال المكتب)', 'Case profitability (firm money)')}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Figure
                label={t('الأتعاب المحققة', 'Fees earned')}
                value={f.revenue}
                loading={financialsLoading}
              />
              <Figure
                label={t('مصروفات المكتب على القضية', 'Firm expenses on the case')}
                value={f.expenses}
                loading={financialsLoading}
              />
              <Figure
                label={t('صافي الربح', 'Net profit')}
                value={f.profit}
                loading={financialsLoading}
                tone="signed"
                strong
              />
              <Figure
                label={t('المفوتر (شامل الضريبة)', 'Invoiced (incl. VAT)')}
                value={f.billed}
                loading={financialsLoading}
              />
              <Figure
                label={t('المحصّل', 'Collected')}
                value={f.collected}
                loading={financialsLoading}
              />
              <Figure
                label={t('المتبقي على الموكل', 'Still owed by the client')}
                value={f.outstanding}
                loading={financialsLoading}
                strong
              />
            </CardContent>
          </Card>
          <Card className="border-trust/40 bg-trust/5">
            <CardHeader>
              <CardTitle className="text-base text-trust">
                {t('أمانات الموكل لهذه القضية', 'Client trust for this case')}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Figure
                label={t('أمانات مستلمة', 'Trust received')}
                value={f.trustReceived}
                loading={financialsLoading}
                tone="trust"
              />
              <Figure
                label={t('مصروف من الأمانات', 'Spent from trust')}
                value={f.trustSpent}
                loading={financialsLoading}
                tone="trust"
              />
              <Figure
                label={t('المتبقي من أمانات القضية', 'Trust remaining for this case')}
                value={(f.trustReceived - f.trustSpent) as Fils}
                loading={financialsLoading}
                tone="trust"
                strong
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {children}

      <CaseFormDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  )
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </>
  )
}

function Figure({
  label,
  value,
  loading,
  tone = 'auto',
  strong,
}: {
  label: string
  value: Fils
  loading?: boolean
  tone?: 'auto' | 'signed' | 'trust'
  strong?: boolean
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="h-6 w-24" />
      ) : (
        <Money
          value={value}
          tone={tone}
          className={cn(strong ? 'text-lg font-semibold' : 'font-medium')}
        />
      )}
    </div>
  )
}
