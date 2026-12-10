import { useMemo, useState } from 'react'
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
import { isUnderTag, type Account } from '@/domain/accounting'
import { AccountSelectField, useAccountsIndex } from '@/features/accounts'
import { todayISO } from '@/lib/dates'
import { PAYMENT_METHOD_OPTIONS } from '@/lib/payment-methods'
import { useCreatePartner, usePartnerDeposit, useUpdatePartner } from '../hooks/use-partners'
import {
  depositFormSchema,
  partnerFormSchema,
  type DepositFormValues,
  type PartnerFormValues,
} from '../schemas/partner-schema'
import type { PartnerSummary } from '../types'
import { displayName, getLang, t } from '@/lib/i18n'

export type PartnerDialogState =
  | { mode: 'create' }
  | { mode: 'edit'; partner: PartnerSummary }
  | { mode: 'deposit'; partner: PartnerSummary }
  | null

export function PartnerDialogs({
  state,
  onClose,
}: {
  state: PartnerDialogState
  onClose: () => void
}) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {state?.mode === 'deposit' ? (
          <DepositForm key={state.partner.id} partner={state.partner} onDone={onClose} />
        ) : state ? (
          <PartnerForm
            key={state.mode === 'edit' ? state.partner.id : 'new'}
            partner={state.mode === 'edit' ? state.partner : undefined}
            onDone={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function PartnerForm({ partner, onDone }: { partner?: PartnerSummary; onDone: () => void }) {
  const create = useCreatePartner()
  const update = useUpdatePartner()
  const [serverError, setServerError] = useState<unknown>(null)
  const defaultValues: PartnerFormValues = {
    name: partner?.name ?? '',
    nameEn: partner?.nameEn ?? '',
    sharePercent: partner?.sharePercent ?? null,
    isActive: partner?.isActive ?? true,
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: partnerFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const v = partnerFormSchema.parse(value)
      try {
        if (partner) await update.mutateAsync({ id: partner.id, input: v })
        else
          await create.mutateAsync({ name: v.name, nameEn: v.nameEn, sharePercent: v.sharePercent })
        onDone()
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
            {partner
              ? t('تعديل بيانات الشريك', 'Edit partner details')
              : t('إضافة شريك', 'Add partner')}
          </DialogTitle>
          <DialogDescription>
            {partner
              ? t(
                  `حسابه الجاري: ${partner.accountCode} — ${partner.accountName}`,
                  `Current account: ${partner.accountCode} — ${partner.accountName}`,
                )
              : t(
                  'يُنشأ للشريك حساب جارٍ فرعي تحت «جاري الشركاء» تلقائيًا.',
                  "A current sub-account under “Partners' current accounts” is created for the partner automatically.",
                )}
          </DialogDescription>
        </DialogHeader>
        <form.AppField
          name="name"
          children={(f) => (
            <f.TextField
              label={t('اسم الشريك بالعربية', 'Partner name in Arabic')}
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
              label={t('اسم الشريك بالإنجليزية', 'Partner name in English')}
              required={getLang() === 'en'}
              autoFocus={getLang() === 'en'}
              ltr
            />
          )}
        />
        <form.AppField
          name="sharePercent"
          children={(f) => (
            <f.NumberField
              label={t('نسبة الشريك في الأرباح', "Partner's profit share")}
              required
              decimal
              suffix="%"
              description={t(
                'مجموع نسب الشركاء النشطين لا يتجاوز 100%',
                "Active partners' shares can't exceed 100% in total",
              )}
            />
          )}
        />
        {partner && (
          <form.AppField
            name="isActive"
            children={(f) => (
              <f.SwitchField
                label={t('شريك نشط', 'Active partner')}
                description={t(
                  'لا يمكن إيقاف شريك وفي حسابه الجاري رصيد',
                  "A partner with a balance in their current account can't be deactivated",
                )}
              />
            )}
          />
        )}
        <FormAlert error={serverError} />
        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <form.SubmitButton>
            {partner ? t('حفظ', 'Save') : t('إضافة الشريك', 'Add partner')}
          </form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}

function DepositForm({ partner, onDone }: { partner: PartnerSummary; onDone: () => void }) {
  const deposit = usePartnerDeposit()
  const { accounts, byId } = useAccountsIndex()
  const [serverError, setServerError] = useState<unknown>(null)
  const isFirmMoney = useMemo(
    () => (a: Account) => isUnderTag(a, byId, 'bank') || isUnderTag(a, byId, 'cash'),
    [byId],
  )
  const firstBank =
    accounts
      .filter((a) => !a.isGroup && a.isActive && isUnderTag(a, byId, 'bank'))
      .sort((a, b) => a.code.localeCompare(b.code))[0]?.id ?? ''
  const defaultValues: DepositFormValues = {
    date: todayISO(),
    amount: null,
    accountId: firstBank,
    method: 'bank_transfer',
    reference: '',
    memo: '',
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: depositFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const v = depositFormSchema.parse(value)
      try {
        await deposit.mutateAsync({
          partnerId: partner.id,
          date: v.date,
          amount: v.amount,
          accountId: v.accountId,
          method: v.method,
          ...(v.reference ? { reference: v.reference } : {}),
          ...(v.memo ? { memo: v.memo } : {}),
        })
        onDone()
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
            {t('إيداع من الشريك —', 'Deposit from partner —')} {displayName(partner)}
          </DialogTitle>
          <DialogDescription>
            {t(
              'مبلغ يدفعه الشريك للمكتب: مدين البنك/الصندوق، دائن جاري الشريك.',
              "Money the partner pays into the firm: debit bank/cash, credit the partner's current account.",
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField
            name="date"
            children={(f) => <f.DateField label={t('التاريخ', 'Date')} required />}
          />
          <form.AppField
            name="amount"
            children={(f) => <f.MoneyField label={t('المبلغ', 'Amount')} required />}
          />
          <form.AppField
            name="method"
            children={(f) => (
              <f.SelectField
                label={t('طريقة الدفع', 'Payment method')}
                required
                options={PAYMENT_METHOD_OPTIONS}
              />
            )}
          />
          <form.AppField
            name="accountId"
            children={() => (
              <AccountSelectField
                label={t('أُودع في', 'Deposited to')}
                required
                filter={isFirmMoney}
              />
            )}
          />
          <form.AppField
            name="reference"
            children={(f) => <f.TextField label={t('المرجع', 'Reference')} />}
          />
          <form.AppField
            name="memo"
            children={(f) => <f.TextField label={t('البيان', 'Description')} />}
          />
        </div>
        <FormAlert error={serverError} />
        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <form.SubmitButton>
            {t('تسجيل وترحيل الإيداع', 'Record and post deposit')}
          </form.SubmitButton>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
