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
import { zISODate, zRequiredText } from '@/lib/validation'
import type { ISODate } from '@/types'
import { t } from '@/lib/i18n'

const schema = z.object({ date: zISODate(), reason: zRequiredText(300) })

interface CancelDocumentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  /** Earliest allowed cancellation date (the document date). */
  minDate: ISODate
  onConfirm: (input: { date: ISODate; reason: string }) => Promise<unknown>
}

/** Cancel a posted document: its journal entry is reversed on the chosen date. */
export function CancelDocumentDialog({
  open,
  onOpenChange,
  title,
  description,
  minDate,
  onConfirm,
}: CancelDocumentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <CancelForm
            {...{ title, description, minDate, onConfirm }}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CancelForm({
  title,
  description,
  minDate,
  onConfirm,
  onClose,
}: Omit<CancelDocumentDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const [serverError, setServerError] = useState<unknown>(null)
  const today = todayISO()
  const form = useAppForm({
    defaultValues: { date: today < minDate ? minDate : today, reason: '' } as z.input<
      typeof schema
    >,
    validators: { onChange: schema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        await onConfirm(schema.parse(value))
        onClose()
      } catch (error) {
        setServerError(error)
      }
    },
  })
  return (
    <form.AppForm>
      <form.Form className="space-y-5">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form.AppField
          name="date"
          children={(f) => (
            <f.DateField
              label={t('تاريخ الإلغاء', 'Cancellation date')}
              required
              minDate={minDate}
            />
          )}
        />
        <form.AppField
          name="reason"
          children={(f) => (
            <f.TextField label={t('سبب الإلغاء', 'Reason for cancelling')} required autoFocus />
          )}
        />
        <FormAlert error={serverError} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('تراجع', 'Go back')}
          </Button>
          <form.SubmitButton variant="destructive" pendingLabel={t('جارٍ الإلغاء…', 'Cancelling…')}>
            {t('تأكيد الإلغاء', 'Confirm cancellation')}
          </form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
