import { PlusIcon, Trash2Icon } from 'lucide-react'
import { Money } from '@/components/common'
import { MoneyInput } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { documentTotals, type Account, type VatSpec } from '@/domain/accounting'
import { AccountSelect } from '@/features/accounts'
import type { Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { newLine, type LineDraft } from '../hooks/use-document-lines'
import { t } from '@/lib/i18n'

const isRevenue = (a: Account) => a.type === 'revenue'
const GRID = 'md:grid-cols-[2rem_minmax(12rem,2fr)_minmax(12rem,1.2fr)_10rem_2.25rem]'

interface DocumentLinesEditorProps {
  value: LineDraft[]
  onChange: (lines: LineDraft[]) => void
  vat: VatSpec
  /** Highlight empty required cells (after a submit attempt). */
  showErrors?: boolean
  defaultRevenueAccountId?: Id
}

/** Fee lines with revenue account + live subtotal / VAT / total. */
export function DocumentLinesEditor({
  value,
  onChange,
  vat,
  showErrors,
  defaultRevenueAccountId = '',
}: DocumentLinesEditorProps) {
  const update = (uid: string, patch: Partial<LineDraft>) =>
    onChange(value.map((l) => (l.uid === uid ? { ...l, ...patch } : l)))
  const totals = documentTotals(
    value.map((l) => ({ amount: (l.amount ?? 0) as Fils })),
    vat,
  )

  return (
    <div className="rounded-lg border">
      <div
        className={cn(
          'hidden gap-3 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground md:grid',
          GRID,
        )}
      >
        <span>#</span>
        <span>{t('البيان', 'Description')}</span>
        <span>{t('حساب الإيراد', 'Revenue account')}</span>
        <span className="text-end">{t('المبلغ (قبل الضريبة)', 'Amount (before VAT)')}</span>
        <span />
      </div>
      <div role="list" aria-label={t('بنود المستند', 'Document lines')} className="divide-y">
        {value.map((line, i) => {
          const n = i + 1
          return (
            <div
              key={line.uid}
              role="listitem"
              className={cn('grid items-start gap-3 px-4 py-3', GRID)}
            >
              <span className="num pt-2 text-sm text-muted-foreground">{n}</span>
              <Input
                aria-label={t(`بيان البند ${n}`, `Line ${n} description`)}
                value={line.description}
                placeholder={t(
                  'مثال: أتعاب الدعوى — المرحلة الابتدائية',
                  'e.g. Case fees — first instance',
                )}
                onChange={(e) => update(line.uid, { description: e.target.value })}
                aria-invalid={showErrors && !line.description.trim()}
              />
              <AccountSelect
                aria-label={t(`حساب إيراد البند ${n}`, `Line ${n} revenue account`)}
                value={line.revenueAccountId || null}
                onValueChange={(v) => update(line.uid, { revenueAccountId: v ?? '' })}
                filter={isRevenue}
                placeholder={t('حساب الإيراد', 'Revenue account')}
                aria-invalid={showErrors && !line.revenueAccountId}
              />
              <MoneyInput
                aria-label={t(`مبلغ البند ${n}`, `Line ${n} amount`)}
                value={line.amount}
                onValueChange={(v) => update(line.uid, { amount: v })}
                aria-invalid={showErrors && !(line.amount && line.amount > 0)}
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                disabled={value.length <= 1}
                onClick={() => onChange(value.filter((l) => l.uid !== line.uid))}
                aria-label={t(`حذف البند ${n}`, `Delete line ${n}`)}
              >
                <Trash2Icon />
              </Button>
            </div>
          )
        })}
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4 border-t bg-muted/30 px-4 py-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onChange([...value, newLine(defaultRevenueAccountId)])}
        >
          <PlusIcon />
          {t('إضافة بند', 'Add line')}
        </Button>
        <dl
          className="grid min-w-64 grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm"
          aria-live="polite"
        >
          <dt className="text-muted-foreground">{t('الإجمالي قبل الضريبة', 'Subtotal')}</dt>
          <dd>
            <Money value={totals.subtotal} />
          </dd>
          <dt className="text-muted-foreground">
            {t('ضريبة القيمة المضافة', 'VAT')}{' '}
            {vat.enabled ? `${vat.rateBp / 100}%` : t('(غير مطبقة)', '(not applied)')}
          </dt>
          <dd>
            <Money value={totals.vat} />
          </dd>
          <dt className="font-semibold">{t('الإجمالي المستحق', 'Total due')}</dt>
          <dd>
            <Money value={totals.total} className="text-base font-semibold" />
          </dd>
        </dl>
      </div>
    </div>
  )
}
