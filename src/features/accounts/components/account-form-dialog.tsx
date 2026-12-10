import { useState } from 'react'
import { useAppForm, FormAlert } from '@/components/form'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { suggestChildCode } from '@/domain/accounting'
import { useAccountsIndex, useCreateAccount, useUpdateAccount } from '../hooks/use-accounts'
import { accountFormSchema, type AccountFormValues } from '../schemas/account-schema'
import { ACCOUNT_TYPE_LABELS, type Account } from '../types'
import { AccountSelectField } from './account-select'
import { getLang, t } from '@/lib/i18n'

export type AccountDialogState =
  { mode: 'create'; parentId?: string } | { mode: 'edit'; account: Account } | null

interface AccountFormDialogProps {
  state: AccountDialogState
  onClose: () => void
}

export function AccountFormDialog({ state, onClose }: AccountFormDialogProps) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {state && (
          <AccountForm
            key={state.mode === 'edit' ? state.account.id : `new-${state.parentId ?? ''}`}
            state={state}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AccountForm({
  state,
  onDone,
}: {
  state: NonNullable<AccountDialogState>
  onDone: () => void
}) {
  const { accounts, byId } = useAccountsIndex()
  const create = useCreateAccount()
  const update = useUpdateAccount()
  const [serverError, setServerError] = useState<unknown>(null)
  const isEdit = state.mode === 'edit'
  const editing = isEdit ? state.account : null
  const hasChildren = editing ? accounts.some((a) => a.parentId === editing.id) : false

  const suggestFor = (parentId: string) => {
    const parent = byId.get(parentId)
    return parent ? suggestChildCode(parent, accounts) : ''
  }

  const initialParent = editing
    ? (editing.parentId ?? '')
    : ((state.mode === 'create' ? state.parentId : '') ?? '')
  const defaultValues: AccountFormValues = editing
    ? {
        parentId: editing.parentId ?? 'root',
        code: editing.code,
        name: editing.name,
        nameEn: editing.nameEn ?? '',
        isGroup: editing.isGroup,
        description: editing.description ?? '',
        descriptionEn: editing.descriptionEn ?? '',
      }
    : {
        parentId: initialParent,
        code: initialParent ? suggestFor(initialParent) : '',
        name: '',
        nameEn: '',
        isGroup: false,
        description: '',
        descriptionEn: '',
      }

  const form = useAppForm({
    defaultValues,
    validators: { onChange: accountFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const v = accountFormSchema.parse(value)
      try {
        if (editing)
          await update.mutateAsync({
            id: editing.id,
            input: {
              code: v.code,
              name: v.name,
              nameEn: v.nameEn,
              description: v.description,
              descriptionEn: v.descriptionEn,
            },
          })
        else
          await create.mutateAsync({
            parentId: v.parentId,
            code: v.code,
            name: v.name,
            nameEn: v.nameEn,
            isGroup: v.isGroup,
            description: v.description,
            descriptionEn: v.descriptionEn,
          })
        onDone()
      } catch (error) {
        setServerError(error)
      }
    },
  })

  const parent = form.state.values.parentId ? byId.get(form.state.values.parentId) : undefined

  return (
    <form.AppForm>
      <form.Form className="space-y-5">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t('تعديل حساب', 'Edit account') : t('إضافة حساب', 'Add account')}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `${editing?.code} — ${editing?.name}`
              : t(
                  'يرث الحساب الجديد نوع الحساب الأب، ويبدأ كوده بكود الأب.',
                  "The new account inherits the parent's type, and its code starts with the parent's code.",
                )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          {!isEdit && (
            <form.AppField
              name="parentId"
              listeners={{ onChange: ({ value }) => form.setFieldValue('code', suggestFor(value)) }}
              children={() => (
                <AccountSelectField
                  label={t('الحساب الأب', 'Parent account')}
                  required
                  scope="groups"
                  placeholder={t('اختر الحساب الأب', 'Choose the parent account')}
                />
              )}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <form.AppField
              name="code"
              children={(f) => (
                <f.TextField
                  label={t('كود الحساب', 'Account code')}
                  required
                  ltr
                  description={
                    isEdit && hasChildren
                      ? t(
                          'لا يمكن تغيير كود حساب له فروع',
                          "The code of an account with sub-accounts can't be changed",
                        )
                      : undefined
                  }
                />
              )}
            />
            <form.AppField
              name="name"
              children={(f) => (
                <f.TextField
                  label={t('اسم الحساب (عربي)', 'Account name (Arabic)')}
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
                  label={t('اسم الحساب (إنجليزي)', 'Account name (English)')}
                  required={getLang() === 'en'}
                  autoFocus={getLang() === 'en'}
                  ltr
                />
              )}
            />
          </div>
          {!isEdit && (
            <form.AppField
              name="isGroup"
              children={(f) => (
                <f.SwitchField
                  label={t('حساب تجميعي', 'Group account')}
                  description={t(
                    'الحساب التجميعي يضم حسابات فرعية ولا يقبل قيودًا مباشرة.',
                    "A group account holds sub-accounts and doesn't take entries directly.",
                  )}
                />
              )}
            />
          )}
          {/* one description per language; this edits the one for the language on screen */}
          <form.AppField
            name={getLang() === 'en' ? 'descriptionEn' : 'description'}
            children={(f) => (
              <f.TextareaField label={t('وصف (اختياري)', 'Description (optional)')} rows={2} />
            )}
          />
          {(parent ?? editing) && (
            <p className="text-xs text-muted-foreground">
              {t('نوع الحساب:', 'Account type:')}{' '}
              {t(ACCOUNT_TYPE_LABELS[(editing ?? parent)?.type ?? 'asset'])}
            </p>
          )}
        </div>

        <FormAlert error={serverError} />

        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <form.SubmitButton>
            {isEdit ? t('حفظ التعديلات', 'Save changes') : t('إضافة الحساب', 'Add account')}
          </form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
