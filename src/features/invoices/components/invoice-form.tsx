import { useState } from 'react'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { vatFor } from '@/domain/accounting'
import { CaseSelectField, useCasesIndex } from '@/features/cases'
import { ClientSelectField } from '@/features/clients'
import { useFirmSettings } from '@/features/settings'
import { addDaysISO, todayISO } from '@/lib/dates'
import type { Id } from '@/types'
import { useCreateInvoice, useIssueInvoice, useUpdateInvoice } from '../hooks/use-invoices'
import {
  invoiceFormSchema,
  toInvoiceInput,
  type InvoiceFormValues,
} from '../schemas/invoice-schema'
import type { InvoiceDetail, InvoiceSummary } from '../types'
import { DocumentLinesEditor } from './document-lines-editor'
import { newLine, useDefaultRevenueAccount, type LineDraft } from '../hooks/use-document-lines'
import { t } from '@/lib/i18n'

interface InvoiceFormProps {
  invoice?: InvoiceDetail
  defaults?: { clientId?: Id; caseId?: Id }
  onSaved: (invoice: InvoiceSummary) => void
  onCancel: () => void
}

interface SubmitAction {
  action: 'issue' | 'draft'
}

export function InvoiceForm({ invoice, defaults, onSaved, onCancel }: InvoiceFormProps) {
  const settings = useFirmSettings()
  const { byId: casesById } = useCasesIndex()
  const defaultRevenue = useDefaultRevenueAccount()
  const create = useCreateInvoice()
  const update = useUpdateInvoice()
  const issue = useIssueInvoice()
  const [serverError, setServerError] = useState<unknown>(null)
  // If issuing fails after the draft was saved, retries update that draft instead of duplicating it.
  const [draftId, setDraftId] = useState<Id | undefined>(invoice?.id)

  const vatSettings = settings.data?.vat
  const rateBp = invoice?.vat.rateBp ?? vatSettings?.rateBp ?? 500
  const today = todayISO()
  const initialCase = invoice?.caseId ?? defaults?.caseId
  const defaultValues: InvoiceFormValues = invoice
    ? {
        clientId: invoice.clientId,
        caseId: invoice.caseId ?? '',
        subject: invoice.subject ?? '',
        date: invoice.date,
        dueDate: invoice.dueDate,
        vatEnabled: invoice.vat.enabled,
        lines: invoice.lines.map((l) => ({ ...l, uid: l.id })),
        notes: invoice.notes ?? '',
      }
    : {
        clientId: defaults?.clientId ?? '',
        caseId: defaults?.caseId ?? '',
        subject: '',
        date: today,
        dueDate: addDaysISO(today, 30),
        vatEnabled: vatSettings ? vatFor(today, vatSettings).enabled : true,
        lines: [
          newLine(defaultRevenue(initialCase ? casesById.get(initialCase)?.type : undefined)),
        ],
        notes: '',
      }

  const form = useAppForm({
    defaultValues,
    validators: { onChange: invoiceFormSchema },
    onSubmitMeta: { action: 'issue' } as SubmitAction,
    onSubmit: async ({ value, meta }) => {
      setServerError(null)
      const input = toInvoiceInput(invoiceFormSchema.parse(value), rateBp)
      try {
        let saved = draftId
          ? await update.mutateAsync({ id: draftId, input })
          : await create.mutateAsync(input)
        setDraftId(saved.id)
        if (meta.action === 'issue') saved = await issue.mutateAsync(saved.id)
        onSaved(saved)
      } catch (error) {
        setServerError(error)
      }
    },
  })

  return (
    <form.AppForm>
      <form.Form className="space-y-6" preventEnterSubmit>
        <Card>
          <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <form.AppField
              name="clientId"
              listeners={{ onChange: () => form.setFieldValue('caseId', '') }}
              children={() => (
                <ClientSelectField
                  label={t('الموكل', 'Client')}
                  required
                  className="lg:col-span-2"
                />
              )}
            />
            <form.Subscribe selector={(s) => s.values.clientId}>
              {(clientId) => (
                <form.AppField
                  name="caseId"
                  listeners={{
                    onChange: ({ value }) => {
                      // New blank lines follow the case type's revenue account.
                      const type = value ? casesById.get(value)?.type : undefined
                      const lines = form.getFieldValue('lines') as LineDraft[]
                      form.setFieldValue(
                        'lines',
                        lines.map((l) =>
                          l.amount || l.description
                            ? l
                            : { ...l, revenueAccountId: defaultRevenue(type) },
                        ),
                      )
                    },
                  }}
                  children={() => (
                    <CaseSelectField
                      label={t('القضية', 'Case')}
                      clientId={clientId || null}
                      className="lg:col-span-2"
                    />
                  )}
                />
              )}
            </form.Subscribe>
            <form.AppField
              name="subject"
              children={(f) => (
                <f.TextField
                  label={t('الموضوع', 'Subject')}
                  placeholder={t(
                    'يُطبع تحت «بخصوص» — مثال: أتعاب الدعوى التجارية',
                    'Printed under “Re” — e.g. Fees for the commercial case',
                  )}
                  className="md:col-span-2 lg:col-span-4"
                />
              )}
            />
            <form.AppField
              name="date"
              listeners={{
                onChange: ({ value }) => {
                  if (!invoice && vatSettings && value)
                    form.setFieldValue('vatEnabled', vatFor(value, vatSettings).enabled)
                },
              }}
              children={(f) => <f.DateField label={t('تاريخ الفاتورة', 'Invoice date')} required />}
            />
            <form.AppField
              name="dueDate"
              children={(f) => <f.DateField label={t('تاريخ الاستحقاق', 'Due date')} required />}
            />
            <form.AppField
              name="vatEnabled"
              children={(f) => (
                <f.SwitchField
                  label={t(`ضريبة القيمة المضافة ${rateBp / 100}%`, `VAT ${rateBp / 100}%`)}
                  description={
                    vatSettings
                      ? t(
                          `تُطبق على الفواتير من ${vatSettings.effectiveFrom} (تاريخ التسجيل الضريبي)`,
                          `Applies to invoices from ${vatSettings.effectiveFrom} (the VAT registration date)`,
                        )
                      : undefined
                  }
                  className="lg:col-span-2"
                />
              )}
            />
          </CardContent>
        </Card>

        <form.Subscribe
          selector={(s) =>
            [s.values.vatEnabled, s.values.caseId, s.submissionAttempts > 0] as const
          }
        >
          {([vatEnabled, caseId, attempted]) => (
            <form.Field name="lines">
              {(field) => {
                const lines = field.state.value as LineDraft[]
                const incomplete = lines.some(
                  (l) => !l.description.trim() || !l.amount || l.amount <= 0 || !l.revenueAccountId,
                )
                return (
                  <div className="space-y-2">
                    <DocumentLinesEditor
                      value={lines}
                      onChange={(next) => field.handleChange(next)}
                      vat={{ enabled: vatEnabled, rateBp }}
                      showErrors={attempted}
                      defaultRevenueAccountId={defaultRevenue(
                        caseId ? casesById.get(caseId)?.type : undefined,
                      )}
                    />
                    {attempted && incomplete && (
                      <p role="alert" className="text-sm text-destructive">
                        {t(
                          'أكمل البيان والمبلغ وحساب الإيراد لكل بند.',
                          'Complete the description, amount and revenue account for each line.',
                        )}
                      </p>
                    )}
                  </div>
                )
              }}
            </form.Field>
          )}
        </form.Subscribe>

        <form.AppField
          name="notes"
          children={(f) => (
            <f.TextareaField
              label={t('ملاحظات تظهر على الفاتورة', 'Notes shown on the invoice')}
              rows={2}
            />
          )}
        />

        <FormAlert error={serverError} />

        <div className="flex flex-wrap items-center gap-2">
          <form.SubmitButton pendingLabel={t('جارٍ الإصدار…', 'Issuing…')}>
            {t('حفظ وإصدار الفاتورة', 'Save and issue invoice')}
          </form.SubmitButton>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (
              <Button
                variant="secondary"
                disabled={submitting}
                onClick={() => void form.handleSubmit({ action: 'draft' })}
              >
                {t('حفظ كمسودة', 'Save as draft')}
              </Button>
            )}
          </form.Subscribe>
          <Button variant="ghost" onClick={onCancel}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <p className="ms-auto text-xs text-muted-foreground">
            {t(
              'عند الإصدار تأخذ الفاتورة رقمًا تسلسليًا ويُرحّل قيدها تلقائيًا، ولا يمكن تعديلها بعد ذلك.',
              "When issued, the invoice gets a sequential number and its entry is posted automatically; it can't be edited after that.",
            )}
          </p>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
