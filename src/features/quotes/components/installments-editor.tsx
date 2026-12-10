import { PlusIcon, SplitIcon, Trash2Icon } from 'lucide-react'
import { Money } from '@/components/common'
import { DatePicker, MoneyInput } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { addDaysISO, todayISO } from '@/lib/dates'
import { fils, splitEvenly, sum, type Fils } from '@/lib/money'
import { createId } from '@/lib/utils'
import type { InstallmentDraft } from '../schemas/quote-schema'
import { t } from '@/lib/i18n'

interface InstallmentsEditorProps {
  value: InstallmentDraft[]
  onChange: (next: InstallmentDraft[]) => void
  total: Fils
  startDate: string
  showErrors?: boolean
}

/** Payment schedule (طريقة الدفع). Empty = one payment on invoice. */
export function InstallmentsEditor({
  value,
  onChange,
  total,
  startDate,
  showErrors,
}: InstallmentsEditorProps) {
  const scheduled = sum(value.map((i) => (i.amount ?? 0) as Fils))
  const diff = fils(total - scheduled)
  const update = (uid: string, patch: Partial<InstallmentDraft>) =>
    onChange(value.map((i) => (i.uid === uid ? { ...i, ...patch } : i)))

  const split = (count: number) => {
    const parts = splitEvenly(total, count)
    const base = startDate || todayISO()
    onChange(
      parts.map((amount, idx) => ({
        uid: value[idx]?.uid ?? createId('ins'),
        dueDate: value[idx]?.dueDate || addDaysISO(base, idx * 30),
        amount,
        note: value[idx]?.note ?? (idx === 0 ? t('دفعة مقدمة', 'Advance payment') : ''),
      })),
    )
  }

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{t('جدول الدفعات', 'Payment schedule')}</p>
          <p className="text-xs text-muted-foreground">
            {t(
              'اتركه فارغًا إذا كانت الأتعاب تُسدد دفعة واحدة. مجموع الدفعات يجب أن يساوي الإجمالي شامل الضريبة.',
              'Leave empty if the fees are paid in one go. The installments must add up to the total including VAT.',
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[2, 3, 4].map((n) => (
            <Button
              key={n}
              size="sm"
              variant="ghost"
              onClick={() => split(n)}
              disabled={total <= 0}
            >
              <SplitIcon />
              {n} {t('دفعات', 'installments')}
            </Button>
          ))}
        </div>
      </div>

      {value.length > 0 && (
        <div role="list" aria-label={t('الدفعات', 'Installments')} className="space-y-2">
          {value.map((i, idx) => (
            <div
              key={i.uid}
              role="listitem"
              className="grid items-start gap-2 md:grid-cols-[2rem_12rem_11rem_1fr_2.25rem]"
            >
              <span className="num pt-2 text-sm text-muted-foreground">{idx + 1}</span>
              <DatePicker
                aria-label={t(`تاريخ الدفعة ${idx + 1}`, `Installment ${idx + 1} date`)}
                value={i.dueDate || null}
                onValueChange={(v) => update(i.uid, { dueDate: v ?? '' })}
                aria-invalid={showErrors && !i.dueDate}
              />
              <MoneyInput
                aria-label={t(`مبلغ الدفعة ${idx + 1}`, `Installment ${idx + 1} amount`)}
                value={i.amount}
                onValueChange={(v) => update(i.uid, { amount: v })}
                aria-invalid={showErrors && !(i.amount && i.amount > 0)}
              />
              <Input
                aria-label={t(`ملاحظة الدفعة ${idx + 1}`, `Installment ${idx + 1} note`)}
                placeholder={t('مثال: عند صدور الحكم', 'e.g. When the judgment is issued')}
                value={i.note}
                onChange={(e) => update(i.uid, { note: e.target.value })}
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => onChange(value.filter((x) => x.uid !== i.uid))}
                aria-label={t(`حذف الدفعة ${idx + 1}`, `Delete installment ${idx + 1}`)}
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            onChange([
              ...value,
              {
                uid: createId('ins'),
                dueDate: addDaysISO(
                  value.at(-1)?.dueDate || startDate || todayISO(),
                  value.length ? 30 : 0,
                ),
                amount: diff > 0 ? diff : null,
                note: '',
              },
            ])
          }
        >
          <PlusIcon />
          {t('إضافة دفعة', 'Add installment')}
        </Button>
        {value.length > 0 && (
          <p aria-live="polite" className={diff === 0 ? 'text-success' : 'text-destructive'}>
            {diff === 0 ? (
              t('مجموع الدفعات يطابق الإجمالي ✓', 'Installments match the total ✓')
            ) : (
              <>
                {t('الفرق عن الإجمالي:', 'Difference from the total:')}{' '}
                <Money value={fils(Math.abs(diff))} tone="none" />{' '}
                {diff > 0 ? t('(ناقص)', '(short)') : t('(زائد)', '(over)')}
              </>
            )}
          </p>
        )}
      </div>
    </div>
  )
}
