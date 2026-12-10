import { useState } from 'react'
import { FormAlert, useAppForm } from '@/components/form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { fiscalYearRange, todayISO, vatPeriodFor } from '@/lib/dates'
import { percentToBasisPoints } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import type { FirmSettings } from '@/types'
import { useUpdateSettings } from '../hooks/use-settings'
import { taxSettingsSchema, type TaxSettingsValues } from '../schemas/settings-schema'
import { MONTH_OPTIONS } from '../types'
import { L, t } from '@/lib/i18n'

const PERIOD_OPTIONS = [
  { value: '3', label: L('ربع سنوي (3 أشهر)', 'Quarterly (3 months)') },
  { value: '1', label: L('شهري', 'Monthly') },
]

export function TaxSettingsForm({ settings }: { settings: FirmSettings }) {
  const update = useUpdateSettings()
  const f = useFormat()
  const [serverError, setServerError] = useState<unknown>(null)
  const defaultValues: TaxSettingsValues = {
    vatEnabled: settings.vat.enabled,
    vatRate: settings.vat.rateBp / 100,
    vatEffectiveFrom: settings.vat.effectiveFrom,
    periodAnchorMonth: String(settings.vat.periodAnchorMonth),
    periodMonths: settings.vat.periodMonths === 1 ? '1' : '3',
    fiscalYearStartMonth: String(settings.fiscalYearStartMonth),
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: taxSettingsSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const v = taxSettingsSchema.parse(value)
      try {
        await update.mutateAsync({
          ...settings,
          vat: {
            enabled: v.vatEnabled,
            rateBp: percentToBasisPoints(v.vatRate),
            effectiveFrom: v.vatEffectiveFrom,
            periodAnchorMonth: Number(v.periodAnchorMonth),
            periodMonths: Number(v.periodMonths),
          },
          fiscalYearStartMonth: Number(v.fiscalYearStartMonth),
        })
      } catch (error) {
        setServerError(error)
      }
    },
  })
  const today = todayISO()

  return (
    <form.AppForm>
      <form.Form className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('ضريبة القيمة المضافة', 'VAT')}</CardTitle>
            <CardDescription>
              {t(
                'تُطبق على الفواتير المؤرخة من تاريخ السريان، ويمكن إيقافها لكل فاتورة.',
                'Applies to invoices dated from the effective date, and can be turned off per invoice.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <form.AppField
              name="vatEnabled"
              children={(field) => (
                <field.SwitchField
                  label={t('المكتب مسجل في ضريبة القيمة المضافة', 'The firm is VAT-registered')}
                  description={t(
                    'عند الإيقاف تصدر الفواتير بدون ضريبة',
                    'When off, invoices are issued without VAT',
                  )}
                />
              )}
            />
            <form.AppField
              name="vatRate"
              children={(field) => (
                <field.NumberField
                  label={t('نسبة الضريبة', 'VAT rate')}
                  required
                  decimal
                  suffix="%"
                />
              )}
            />
            <form.AppField
              name="vatEffectiveFrom"
              children={(field) => (
                <field.DateField label={t('تاريخ السريان', 'Effective date')} required />
              )}
            />
            <form.AppField
              name="periodMonths"
              children={(field) => (
                <field.SelectField
                  label={t('الفترة الضريبية', 'Tax period')}
                  required
                  options={PERIOD_OPTIONS}
                />
              )}
            />
            <form.AppField
              name="periodAnchorMonth"
              children={(field) => (
                <field.SelectField
                  label={t('شهر بداية الفترات', 'First month of the periods')}
                  required
                  options={MONTH_OPTIONS}
                  description={t(
                    'من شهادة التسجيل: مثل 1 مارس → مارس–مايو، يونيو–أغسطس…',
                    'From the registration certificate: e.g. 1 March → Mar–May, Jun–Aug…',
                  )}
                />
              )}
            />
            <form.Subscribe
              selector={(s) => [s.values.periodAnchorMonth, s.values.periodMonths] as const}
            >
              {([anchor, months]) => {
                const p = vatPeriodFor(today, Number(anchor) || 1, Number(months) || 3)
                return (
                  <p className="self-end rounded-md bg-muted/60 p-3 text-sm" aria-live="polite">
                    {t('الفترة الحالية:', 'Current period:')}{' '}
                    <span className="num font-medium">
                      {f.date(p.from)} — {f.date(p.to)}
                    </span>
                  </p>
                )
              }}
            </form.Subscribe>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('السنة المالية', 'Fiscal year')}</CardTitle>
            <CardDescription>
              {t(
                'تحدد الفترة الافتراضية للتقارير وأرباح السنة في المركز المالي.',
                "Sets the default report period and the year's profit on the balance sheet.",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <form.AppField
              name="fiscalYearStartMonth"
              children={(field) => (
                <field.SelectField
                  label={t('شهر بداية السنة المالية', 'Fiscal year start month')}
                  required
                  options={MONTH_OPTIONS}
                />
              )}
            />
            <form.Subscribe selector={(s) => s.values.fiscalYearStartMonth}>
              {(start) => {
                const fy = fiscalYearRange(today, Number(start) || 1)
                return (
                  <p className="self-end rounded-md bg-muted/60 p-3 text-sm" aria-live="polite">
                    {t('السنة المالية الحالية:', 'Current fiscal year:')}{' '}
                    <span className="num font-medium">
                      {f.date(fy.from)} — {f.date(fy.to)}
                    </span>
                  </p>
                )
              }}
            </form.Subscribe>
          </CardContent>
        </Card>

        <FormAlert error={serverError} />
        <form.SubmitButton>
          {t('حفظ إعدادات الضريبة والسنة المالية', 'Save VAT and fiscal year settings')}
        </form.SubmitButton>
      </form.Form>
    </form.AppForm>
  )
}
