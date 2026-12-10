import { useState } from 'react'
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
import { ClientSelectField } from '@/features/clients'
import type { Id } from '@/types'
import { useCreateCase, useUpdateCase } from '../hooks/use-cases'
import { caseFormSchema, caseToFormValues, toCaseInput } from '../schemas/case-schema'
import {
  CASE_STAGE_LABELS,
  CASE_STATUS_MAP,
  CASE_TYPE_LABELS,
  COURT_SUGGESTIONS,
  toOptions,
  type Case,
} from '../types'
import { t } from '@/lib/i18n'

export type CaseDialogState =
  { mode: 'create'; clientId?: Id } | { mode: 'edit'; case: Case } | null

interface CaseFormDialogProps {
  state: CaseDialogState
  onClose: () => void
  onCreated?: (created: Case) => void
}

const typeOptions = toOptions(CASE_TYPE_LABELS)
const stageOptions = toOptions(CASE_STAGE_LABELS)
const statusOptions = Object.entries(CASE_STATUS_MAP).map(([value, s]) => ({
  value,
  label: s.label,
}))

export function CaseFormDialog({ state, onClose, onCreated }: CaseFormDialogProps) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {state && (
          <CaseForm
            key={state.mode === 'edit' ? state.case.id : `new-${state.clientId ?? ''}`}
            state={state}
            onDone={(created) => {
              onClose()
              if (created) onCreated?.(created)
            }}
            onCancel={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CaseForm({
  state,
  onDone,
  onCancel,
}: {
  state: NonNullable<CaseDialogState>
  onDone: (created?: Case) => void
  onCancel: () => void
}) {
  const editing = state.mode === 'edit' ? state.case : undefined
  const fixedClient = state.mode === 'create' ? state.clientId : undefined
  const create = useCreateCase()
  const update = useUpdateCase()
  const [serverError, setServerError] = useState<unknown>(null)

  const form = useAppForm({
    defaultValues: caseToFormValues(editing, fixedClient),
    validators: { onChange: caseFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const input = toCaseInput(caseFormSchema.parse(value))
      try {
        if (editing) {
          await update.mutateAsync({ id: editing.id, input })
          onDone()
        } else onDone(await create.mutateAsync(input))
      } catch (error) {
        setServerError(error)
      }
    },
  })

  return (
    <form.AppForm>
      <form.Form className="space-y-5">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t(`تعديل ملف ${editing.fileNo}`, `Edit case ${editing.fileNo}`)
              : t('فتح ملف قضية', 'Open a case file')}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? editing.title
              : t(
                  'يُعطى الملف رقمًا تسلسليًا للسنة بعد الحفظ (CS-سنة-رقم).',
                  'The case gets a sequential number for the year when saved (CS-year-number).',
                )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField
            name="clientId"
            children={() => (
              <ClientSelectField
                label={t('الموكل', 'Client')}
                required
                disabled={!!fixedClient}
                className="sm:col-span-2"
              />
            )}
          />
          <form.AppField
            name="title"
            children={(f) => (
              <f.TextField
                label={t('موضوع القضية', 'Case subject')}
                required
                autoFocus
                placeholder={t('مثال: مطالبة بقيمة شيكات', 'e.g. Claim for the value of cheques')}
                className="sm:col-span-2"
              />
            )}
          />
          <form.AppField
            name="type"
            children={(f) => (
              <f.SelectField label={t('نوع القضية', 'Case type')} required options={typeOptions} />
            )}
          />
          <form.AppField
            name="stage"
            children={(f) => (
              <f.SelectField label={t('درجة التقاضي', 'Stage')} required options={stageOptions} />
            )}
          />
          <form.AppField
            name="court"
            children={(f) => (
              <f.TextField
                label={t('المحكمة / الجهة', 'Court / authority')}
                suggestions={COURT_SUGGESTIONS.map((court) => t(court))}
              />
            )}
          />
          <form.AppField
            name="courtCaseNo"
            children={(f) => (
              <f.TextField
                label={t('رقم الدعوى', 'Case number')}
                placeholder={t('1234/2026 تجاري كلي', '1234/2026 Commercial')}
              />
            )}
          />
          <form.AppField
            name="opponent"
            children={(f) => <f.TextField label={t('الخصم', 'Opponent')} />}
          />
          <form.AppField
            name="agreedFee"
            children={(f) => (
              <f.MoneyField
                label={t('الأتعاب المتفق عليها', 'Agreed fees')}
                description={t('بدون ضريبة القيمة المضافة — اختياري', 'Excluding VAT — optional')}
              />
            )}
          />
          <form.AppField
            name="openedAt"
            children={(f) => <f.DateField label={t('تاريخ الفتح', 'Opening date')} required />}
          />
          <form.AppField
            name="status"
            children={(f) => (
              <f.SelectField
                label={t('حالة الملف', 'Case status')}
                required
                options={statusOptions}
              />
            )}
          />
          <form.Subscribe
            selector={(s) => s.values.status === 'closed' || !!s.values.closedAt}
            children={(show) =>
              show ? (
                <form.AppField
                  name="closedAt"
                  children={(f) => (
                    <f.DateField label={t('تاريخ الإغلاق', 'Closing date')} clearable />
                  )}
                />
              ) : null
            }
          />
          <form.AppField
            name="notes"
            children={(f) => (
              <f.TextareaField label={t('ملاحظات', 'Notes')} rows={2} className="sm:col-span-2" />
            )}
          />
        </div>

        <FormAlert error={serverError} />

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <form.SubmitButton>
            {editing ? t('حفظ التعديلات', 'Save changes') : t('فتح الملف', 'Open case')}
          </form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
