import { useRef, useState } from 'react'
import { ImageUpIcon, RotateCcwIcon } from 'lucide-react'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { FirmSettings } from '@/types'
import { useUpdateSettings } from '../hooks/use-settings'
import { firmSettingsSchema, type FirmSettingsValues } from '../schemas/settings-schema'
import { t } from '@/lib/i18n'

const DEFAULT_LOGO = '/brand/logo.png'
const MAX_LOGO_BYTES = 300 * 1024

export function FirmSettingsForm({ settings }: { settings: FirmSettings }) {
  const update = useUpdateSettings()
  const [serverError, setServerError] = useState<unknown>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const defaultValues: FirmSettingsValues = {
    nameAr: settings.nameAr,
    nameEn: settings.nameEn,
    licenseNo: settings.licenseNo,
    licenseAuthority: settings.licenseAuthority,
    licenseAuthorityEn: settings.licenseAuthorityEn ?? '',
    licenseExpiry: settings.licenseExpiry,
    trn: settings.trn,
    addressAr: settings.addressAr,
    addressEn: settings.addressEn ?? '',
    phone: settings.phone,
    email: settings.email,
    logoUrl: settings.logoUrl,
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: firmSettingsSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        await update.mutateAsync({ ...settings, ...firmSettingsSchema.parse(value) })
      } catch (error) {
        setServerError(error)
      }
    },
  })

  const readLogo = (file: File | undefined, onLoad: (dataUrl: string) => void) => {
    setLogoError(null)
    if (!file) return
    if (!file.type.startsWith('image/'))
      return setLogoError(
        t('اختر ملف صورة (PNG أو JPG أو SVG)', 'Choose an image file (PNG, JPG or SVG)'),
      )
    if (file.size > MAX_LOGO_BYTES)
      return setLogoError(
        t('حجم الشعار يجب ألا يتجاوز 300 كيلوبايت', 'The logo must be 300 KB or smaller'),
      )
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' && onLoad(reader.result)
    reader.onerror = () => setLogoError(t('تعذّرت قراءة الملف', "Couldn't read the file"))
    reader.readAsDataURL(file)
  }

  return (
    <form.AppForm>
      <form.Form className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('بيانات المكتب', 'Firm details')}</CardTitle>
            <CardDescription>
              {t(
                'تُطبع على الفواتير والسندات والتقارير.',
                'Printed on invoices, vouchers and reports.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <form.AppField
              name="nameAr"
              children={(f) => (
                <f.TextField label={t('اسم المكتب (عربي)', 'Firm name (Arabic)')} required rtl />
              )}
            />
            <form.AppField
              name="nameEn"
              children={(f) => (
                <f.TextField label={t('اسم المكتب (إنجليزي)', 'Firm name (English)')} ltr />
              )}
            />
            <form.AppField
              name="licenseNo"
              children={(f) => (
                <f.TextField
                  label={t('رقم الرخصة المهنية', 'Professional licence number')}
                  required
                  ltr
                />
              )}
            />
            <form.AppField
              name="licenseAuthority"
              children={(f) => (
                <f.TextField label={t('جهة الترخيص (عربي)', 'Licensing authority (Arabic)')} rtl />
              )}
            />
            <form.AppField
              name="licenseAuthorityEn"
              children={(f) => (
                <f.TextField
                  label={t('جهة الترخيص (إنجليزي)', 'Licensing authority (English)')}
                  ltr
                />
              )}
            />
            <form.AppField
              name="licenseExpiry"
              children={(f) => (
                <f.DateField label={t('انتهاء الرخصة', 'Licence expiry')} required />
              )}
            />
            <form.AppField
              name="trn"
              children={(f) => (
                <f.TextField
                  label={t('الرقم الضريبي (TRN)', 'TRN')}
                  required
                  ltr
                  description={t(
                    '15 رقمًا كما في شهادة التسجيل الضريبي',
                    '15 digits, as on the VAT registration certificate',
                  )}
                />
              )}
            />
            <form.AppField
              name="phone"
              children={(f) => <f.TextField label={t('الهاتف', 'Phone')} ltr />}
            />
            <form.AppField
              name="email"
              children={(f) => <f.TextField label={t('البريد الإلكتروني', 'Email')} ltr />}
            />
            <form.AppField
              name="addressAr"
              children={(f) => (
                <f.TextareaField
                  label={t('العنوان (عربي)', 'Address (Arabic)')}
                  rows={2}
                  rtl
                  className="md:col-span-2"
                />
              )}
            />
            <form.AppField
              name="addressEn"
              children={(f) => (
                <f.TextareaField
                  label={t('العنوان (إنجليزي)', 'Address (English)')}
                  description={t(
                    'يُطبع على المستندات عند استخدام الواجهة الإنجليزية.',
                    'Printed on documents when the app is in English.',
                  )}
                  rows={2}
                  className="md:col-span-2"
                  ltr
                />
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('الشعار', 'Logo')}</CardTitle>
            <CardDescription>
              {t(
                'PNG أو JPG أو SVG حتى 300 كيلوبايت؛ يُحفظ مع الإعدادات.',
                'PNG, JPG or SVG up to 300 KB; saved with the settings.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form.Field name="logoUrl">
              {(field) => (
                <div className="flex flex-wrap items-center gap-4">
                  <img
                    src={field.state.value}
                    alt={t('شعار المكتب', 'Firm logo')}
                    className="size-24 rounded-full border bg-white object-contain p-1"
                  />
                  <div className="space-y-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      className="sr-only"
                      id="logo-file"
                      aria-describedby={logoError ? 'logo-error' : undefined}
                      onChange={(e) => {
                        readLogo(e.target.files?.[0], (url) => field.handleChange(url))
                        e.target.value = ''
                      }}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" onClick={() => fileRef.current?.click()}>
                        <ImageUpIcon />
                        {t('رفع شعار', 'Upload logo')}
                      </Button>
                      {field.state.value !== DEFAULT_LOGO && (
                        <Button variant="ghost" onClick={() => field.handleChange(DEFAULT_LOGO)}>
                          <RotateCcwIcon />
                          {t('الشعار الأصلي', 'Original logo')}
                        </Button>
                      )}
                    </div>
                    {logoError && (
                      <p id="logo-error" role="alert" className="text-sm text-destructive">
                        {logoError}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </form.Field>
          </CardContent>
        </Card>

        <FormAlert error={serverError} />
        <form.SubmitButton>{t('حفظ بيانات المكتب', 'Save firm details')}</form.SubmitButton>
      </form.Form>
    </form.AppForm>
  )
}
