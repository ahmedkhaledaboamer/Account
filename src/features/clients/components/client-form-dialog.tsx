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
import { useCreateClient, useUpdateClient } from '../hooks/use-clients'
import { clientFormSchema, clientToFormValues, toClientInput } from '../schemas/client-schema'
import { CLIENT_KIND_LABELS, type Client } from '../types'
import { getLang, t } from '@/lib/i18n'

export type ClientDialogState = { mode: 'create' } | { mode: 'edit'; client: Client } | null

interface ClientFormDialogProps {
  state: ClientDialogState
  onClose: () => void
  onCreated?: (client: Client) => void
}

const kindOptions = Object.entries(CLIENT_KIND_LABELS).map(([value, label]) => ({ value, label }))

export function ClientFormDialog({ state, onClose, onCreated }: ClientFormDialogProps) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {state && (
          <ClientForm
            key={state.mode === 'edit' ? state.client.id : 'new'}
            client={state.mode === 'edit' ? state.client : undefined}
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

function ClientForm({
  client,
  onDone,
  onCancel,
}: {
  client?: Client
  onDone: (created?: Client) => void
  onCancel: () => void
}) {
  const create = useCreateClient()
  const update = useUpdateClient()
  const [serverError, setServerError] = useState<unknown>(null)

  const form = useAppForm({
    defaultValues: clientToFormValues(client),
    validators: { onChange: clientFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const input = toClientInput(clientFormSchema.parse(value))
      try {
        if (client) {
          await update.mutateAsync({ id: client.id, input })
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
            {client
              ? t(`تعديل بيانات ${client.name}`, `Edit ${client.nameEn || client.name}`)
              : t('موكل جديد', 'New client')}
          </DialogTitle>
          <DialogDescription>
            {client
              ? t(`كود الموكل ${client.code}`, `Client code ${client.code}`)
              : t(
                  'يُعطى الموكل كودًا تلقائيًا بعد الحفظ.',
                  'The client gets a code automatically when saved.',
                )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField
            name="kind"
            children={(f) => (
              <f.SelectField
                label={t('نوع الموكل', 'Client type')}
                required
                options={kindOptions}
              />
            )}
          />
          <form.Subscribe
            selector={(s) => s.values.kind}
            children={(kind) => (
              <form.AppField
                name="idNumber"
                children={(f) => (
                  <f.TextField
                    label={
                      kind === 'company'
                        ? t('رقم الرخصة التجارية', 'Trade licence number')
                        : t('رقم الهوية الإماراتية / الجواز', 'Emirates ID / passport number')
                    }
                    ltr
                  />
                )}
              />
            )}
          />
          <form.AppField
            name="name"
            children={(f) => (
              <f.TextField
                label={t('الاسم بالعربية', 'Name in Arabic')}
                required={getLang() === 'ar'}
                autoFocus={getLang() === 'ar'}
                rtl
              />
            )}
          />
          <form.AppField
            name="nameEn"
            children={(f) => (
              <f.TextField
                label={t('الاسم بالإنجليزية', 'Name in English')}
                required={getLang() === 'en'}
                autoFocus={getLang() === 'en'}
                ltr
              />
            )}
          />
          <form.AppField
            name="phone"
            children={(f) => (
              <f.TextField
                label={t('الهاتف', 'Phone')}
                type="tel"
                ltr
                placeholder="+9715XXXXXXXX"
              />
            )}
          />
          <form.AppField
            name="email"
            children={(f) => (
              <f.TextField label={t('البريد الإلكتروني', 'Email')} type="email" ltr />
            )}
          />
          <form.AppField
            name="trn"
            children={(f) => (
              <f.TextField
                label={t('الرقم الضريبي (TRN)', 'TRN')}
                ltr
                maxLength={15}
                description={t(
                  'للموكلين المسجلين في ضريبة القيمة المضافة — يظهر على الفاتورة الضريبية',
                  'For VAT-registered clients — shown on the tax invoice',
                )}
              />
            )}
          />
          <form.AppField
            name="address"
            children={(f) => <f.TextField label={t('العنوان', 'Address')} />}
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
            {client ? t('حفظ التعديلات', 'Save changes') : t('إضافة الموكل', 'Add client')}
          </form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
