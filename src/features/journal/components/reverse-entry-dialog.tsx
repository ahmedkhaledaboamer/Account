import { useState } from 'react'
import { z } from 'zod'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { todayISO } from '@/lib/dates'
import { zISODate, zOptionalText } from '@/lib/validation'
import { useReverseEntry } from '../hooks/use-journal'
import type { JournalEntry } from '../types'
import { t } from '@/lib/i18n'

const schema = z.object({ date: zISODate(), memo: zOptionalText(300) })

interface ReverseEntryDialogProps {
  entry: JournalEntry
  open: boolean
  onOpenChange: (open: boolean) => void
  onReversed?: (reversal: JournalEntry) => void
}

export function ReverseEntryDialog({
  entry,
  open,
  onOpenChange,
  onReversed,
}: ReverseEntryDialogProps) {
  const reverse = useReverseEntry()
  const [serverError, setServerError] = useState<unknown>(null)
  const form = useAppForm({
    defaultValues: { date: todayISO() < entry.date ? entry.date : todayISO(), memo: '' } as z.input<
      typeof schema
    >,
    validators: { onChange: schema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const v = schema.parse(value)
      try {
        const { reversal } = await reverse.mutateAsync({
          id: entry.id,
          input: { date: v.date, ...(v.memo ? { memo: v.memo } : {}) },
        })
        onOpenChange(false)
        onReversed?.(reversal)
      } catch (error) {
        setServerError(error)
      }
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form.AppForm>
          <form.Form className="space-y-5">
            <DialogHeader>
              <DialogTitle>
                {t('عكس القيد', 'Reverse entry')} {entry.number}
              </DialogTitle>
              <DialogDescription>
                {t(
                  'سيُنشأ قيد جديد مُرحّل بنفس الحسابات مع تبديل المدين والدائن. القيد الأصلي يبقى كما هو للحفاظ على سجل المراجعة.',
                  'A new posted entry will be created with the same accounts and the debits and credits swapped. The original entry stays as it is to keep the audit trail.',
                )}
              </DialogDescription>
            </DialogHeader>
            <form.AppField
              name="date"
              children={(f) => (
                <f.DateField
                  label={t('تاريخ القيد العكسي', 'Reversal date')}
                  required
                  minDate={entry.date}
                />
              )}
            />
            <form.AppField
              name="memo"
              children={(f) => (
                <f.TextField
                  label={t('سبب العكس', 'Reason for reversing')}
                  description={t(
                    `افتراضيًا: عكس القيد ${entry.number ?? ''}`,
                    `Default: Reversal of ${entry.number ?? ''}`,
                  )}
                />
              )}
            />
            <FormAlert error={serverError} />
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t('إلغاء', 'Cancel')}
              </Button>
              <form.SubmitButton pendingLabel={t('جارٍ العكس…', 'Reversing…')}>
                {t('إنشاء القيد العكسي', 'Create reversal entry')}
              </form.SubmitButton>
            </DialogFooter>
          </form.Form>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  )
}
