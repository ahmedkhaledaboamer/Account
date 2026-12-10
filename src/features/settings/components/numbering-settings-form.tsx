import { useState } from 'react'
import { FormAlert, useAppForm } from '@/components/form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { todayISO, yearOf } from '@/lib/dates'
import { formatDocNumber } from '@/lib/numbering'
import type { FirmSettings } from '@/types'
import { useSequences, useUpdateSettings } from '../hooks/use-settings'
import { numberingSettingsSchema, type NumberingSettingsValues } from '../schemas/settings-schema'
import { NUMBERED_DOCS } from '../types'
import { t } from '@/lib/i18n'

const PADDING_OPTIONS = ['3', '4', '5', '6'].map((v) => ({
  value: v,
  label: t(`${v} أرقام`, `${v} digits`),
}))

export function NumberingSettingsForm({ settings }: { settings: FirmSettings }) {
  const update = useUpdateSettings()
  const sequences = useSequences()
  const [serverError, setServerError] = useState<unknown>(null)
  const year = yearOf(todayISO())
  const defaultValues: NumberingSettingsValues = {
    padding: String(settings.numbering.padding) as NumberingSettingsValues['padding'],
    prefixes: { ...settings.numbering.prefixes },
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: numberingSettingsSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const v = numberingSettingsSchema.parse(value)
      try {
        await update.mutateAsync({
          ...settings,
          numbering: { padding: Number(v.padding), prefixes: v.prefixes },
        })
      } catch (error) {
        setServerError(error)
      }
    },
  })

  const preview = (prefix: string, padding: string) => {
    const p = prefix.trim().toUpperCase()
    if (!/^[A-Z][A-Z0-9]{0,5}$/.test(p)) return '—'
    const last = sequences.data?.[`${p}-${year}`] ?? 0
    return formatDocNumber({ prefix: p, year, seq: last + 1 }, Number(padding))
  }

  return (
    <form.AppForm>
      <form.Form className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('ترقيم المستندات', 'Document numbering')}</CardTitle>
            <CardDescription>
              {t(
                'الصيغة: البادئة-السنة-التسلسل (مثل INV-',
                'Format: PREFIX-YEAR-SEQUENCE (e.g. INV-',
              )}
              {year}
              {t(
                '-0001). يبدأ التسلسل من جديد كل سنة، وتغيير البادئة يبدأ تسلسلًا جديدًا.',
                '-0001). The sequence restarts every year, and changing a prefix starts a new sequence.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form.AppField
              name="padding"
              children={(f) => (
                <f.SelectField
                  label={t('عدد أرقام التسلسل', 'Sequence digits')}
                  required
                  options={PADDING_OPTIONS}
                  className="max-w-xs"
                />
              )}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  {t('بادئات أرقام المستندات', 'Document number prefixes')}
                </caption>
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th scope="col" className="py-2 text-start font-medium">
                      {t('المستند', 'Document')}
                    </th>
                    <th scope="col" className="w-48 py-2 text-start font-medium">
                      {t('البادئة', 'Prefix')}
                    </th>
                    <th scope="col" className="py-2 text-start font-medium">
                      {t('الرقم التالي', 'Next number')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {NUMBERED_DOCS.map((d) => (
                    <tr key={d.kind} className="border-b last:border-0">
                      <th scope="row" className="py-2 text-start font-normal">
                        {t(d.label)}
                      </th>
                      <td className="py-2 pe-4">
                        <form.AppField
                          name={`prefixes.${d.kind}`}
                          children={(f) => (
                            <f.TextField
                              label={t(`بادئة ${t(d.label)}`, `${t(d.label)} prefix`)}
                              hideLabel
                              ltr
                            />
                          )}
                        />
                      </td>
                      <td className="py-2">
                        <form.Subscribe
                          selector={(s) => [s.values.prefixes[d.kind], s.values.padding] as const}
                        >
                          {([prefix, padding]) => (
                            <span className="num font-mono text-xs">
                              {preview(prefix, padding)}
                            </span>
                          )}
                        </form.Subscribe>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        <FormAlert error={serverError} />
        <form.SubmitButton>{t('حفظ إعدادات الترقيم', 'Save numbering settings')}</form.SubmitButton>
      </form.Form>
    </form.AppForm>
  )
}
