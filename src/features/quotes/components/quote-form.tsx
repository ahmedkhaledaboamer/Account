import { useState } from 'react'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { documentTotals, vatFor } from '@/domain/accounting'
import { CASE_TYPE_LABELS, CaseSelectField, toOptions, useCasesIndex } from '@/features/cases'
import { ClientSelectField } from '@/features/clients'
import {
  DocumentLinesEditor,
  newLine,
  useDefaultRevenueAccount,
  type LineDraft,
} from '@/features/invoices'
import { useFirmSettings } from '@/features/settings'
import { addDaysISO, todayISO } from '@/lib/dates'
import type { Fils } from '@/lib/money'
import type { CaseType, Id } from '@/types'
import { useCreateQuote, useUpdateQuote } from '../hooks/use-quotes'
import {
  quoteFormSchema,
  toQuoteInput,
  type InstallmentDraft,
  type QuoteFormValues,
} from '../schemas/quote-schema'
import type { QuoteSummary } from '../types'
import { InstallmentsEditor } from './installments-editor'
import { L, t } from '@/lib/i18n'

interface QuoteFormProps {
  quote?: QuoteSummary
  defaults?: { clientId?: Id; caseId?: Id }
  onSaved: (quote: QuoteSummary) => void
  onCancel: () => void
}

const DEFAULT_TERMS = L(
  'لا تشمل الأتعاب رسوم المحاكم والخبرة والترجمة والانتقال خارج دبي، وتُسدد من أمانة الموكل أو تُضاف إلى حسابه.\nالأتعاب المسددة غير قابلة للاسترداد بعد مباشرة الإجراءات.',
  "Fees don't include court, expert, translation or travel costs outside Dubai; these are paid from the client's trust or added to the client's account.\nFees paid are non-refundable once proceedings have started.",
)

const caseTypeOptions = toOptions(CASE_TYPE_LABELS)

export function QuoteForm({ quote, defaults, onSaved, onCancel }: QuoteFormProps) {
  const settings = useFirmSettings()
  const { byId: casesById } = useCasesIndex()
  const defaultRevenue = useDefaultRevenueAccount()
  const create = useCreateQuote()
  const update = useUpdateQuote()
  const [serverError, setServerError] = useState<unknown>(null)
  const vatSettings = settings.data?.vat
  const rateBp = quote?.vat.rateBp ?? vatSettings?.rateBp ?? 500
  const today = todayISO()
  const initialCase = defaults?.caseId ? casesById.get(defaults.caseId) : undefined

  const defaultValues: QuoteFormValues = quote
    ? {
        clientId: quote.clientId,
        caseId: quote.caseId ?? '',
        caseType: quote.caseType ?? '',
        title: quote.title,
        date: quote.date,
        validUntil: quote.validUntil,
        vatEnabled: quote.vat.enabled,
        lines: quote.lines.map((l) => ({ ...l, uid: l.id })),
        installments: quote.installments.map((i, idx) => ({
          uid: `ins-${idx}`,
          dueDate: i.dueDate,
          amount: i.amount,
          note: i.note ?? '',
        })),
        terms: quote.terms ?? '',
        notes: quote.notes ?? '',
      }
    : {
        clientId: defaults?.clientId ?? '',
        caseId: defaults?.caseId ?? '',
        caseType: initialCase?.type ?? '',
        title: '',
        date: today,
        validUntil: addDaysISO(today, 14),
        vatEnabled: vatSettings ? vatFor(today, vatSettings).enabled : true,
        lines: [newLine(defaultRevenue(initialCase?.type))],
        installments: [],
        terms: t(DEFAULT_TERMS),
        notes: '',
      }

  const form = useAppForm({
    defaultValues,
    validators: { onChange: quoteFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const input = toQuoteInput(quoteFormSchema.parse(value), rateBp)
      try {
        onSaved(
          quote
            ? await update.mutateAsync({ id: quote.id, input })
            : await create.mutateAsync(input),
        )
      } catch (error) {
        setServerError(error)
      }
    },
  })

  const retypeLines = (type: CaseType | undefined) => {
    const lines = form.getFieldValue('lines') as LineDraft[]
    form.setFieldValue(
      'lines',
      lines.map((l) =>
        l.amount || l.description ? l : { ...l, revenueAccountId: defaultRevenue(type) },
      ),
    )
  }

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
                      const type = value ? casesById.get(value)?.type : undefined
                      if (type) form.setFieldValue('caseType', type)
                      retypeLines(type)
                    },
                  }}
                  children={() => (
                    <CaseSelectField
                      label={t('القضية (إن وُجد ملف)', 'Case (if there is a file)')}
                      clientId={clientId || null}
                      className="lg:col-span-2"
                    />
                  )}
                />
              )}
            </form.Subscribe>
            <form.AppField
              name="title"
              children={(f) => (
                <f.TextField
                  label={t('موضوع العرض', 'Quote subject')}
                  required
                  placeholder={t(
                    'مثال: أتعاب دعوى مطالبة مالية',
                    'e.g. Fees for a financial claim case',
                  )}
                  className="lg:col-span-2"
                />
              )}
            />
            <form.AppField
              name="caseType"
              listeners={{
                onChange: ({ value }) => retypeLines((value || undefined) as CaseType | undefined),
              }}
              children={(f) => (
                <f.SelectField
                  label={t('نوع القضية', 'Case type')}
                  options={caseTypeOptions}
                  placeholder={t('استشارة / غير محدد', 'Consultation / unspecified')}
                />
              )}
            />
            <form.AppField
              name="vatEnabled"
              children={(f) => (
                <f.SwitchField
                  label={t(`ضريبة القيمة المضافة ${rateBp / 100}%`, `VAT ${rateBp / 100}%`)}
                />
              )}
            />
            <form.AppField
              name="date"
              children={(f) => <f.DateField label={t('تاريخ العرض', 'Quote date')} required />}
            />
            <form.AppField
              name="validUntil"
              children={(f) => <f.DateField label={t('صالح حتى', 'Valid until')} required />}
            />
          </CardContent>
        </Card>

        <form.Subscribe
          selector={(s) =>
            [
              s.values.vatEnabled,
              s.values.caseType,
              s.submissionAttempts > 0,
              s.values.date,
            ] as const
          }
        >
          {([vatEnabled, caseType, attempted, date]) => (
            <form.Field name="lines">
              {(linesField) => {
                const lines = linesField.state.value as LineDraft[]
                const vat = { enabled: vatEnabled, rateBp }
                const total = documentTotals(
                  lines.map((l) => ({ amount: (l.amount ?? 0) as Fils })),
                  vat,
                ).total
                return (
                  <div className="space-y-4">
                    <DocumentLinesEditor
                      value={lines}
                      onChange={(next) => linesField.handleChange(next)}
                      vat={vat}
                      showErrors={attempted}
                      defaultRevenueAccountId={defaultRevenue(
                        (caseType || undefined) as CaseType | undefined,
                      )}
                    />
                    <form.Field name="installments">
                      {(insField) => (
                        <InstallmentsEditor
                          value={insField.state.value as InstallmentDraft[]}
                          onChange={(next) => insField.handleChange(next)}
                          total={total}
                          startDate={date}
                          showErrors={attempted}
                        />
                      )}
                    </form.Field>
                  </div>
                )
              }}
            </form.Field>
          )}
        </form.Subscribe>

        <div className="grid gap-4 md:grid-cols-2">
          <form.AppField
            name="terms"
            children={(f) => <f.TextareaField label={t('الشروط', 'Terms')} rows={4} />}
          />
          <form.AppField
            name="notes"
            children={(f) => <f.TextareaField label={t('ملاحظات', 'Notes')} rows={4} />}
          />
        </div>

        <FormAlert error={serverError} />

        <div className="flex flex-wrap items-center gap-2">
          <form.SubmitButton>
            {quote ? t('حفظ التعديلات', 'Save changes') : t('حفظ عرض السعر', 'Save quote')}
          </form.SubmitButton>
          <Button variant="ghost" onClick={onCancel}>
            {t('إلغاء', 'Cancel')}
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
