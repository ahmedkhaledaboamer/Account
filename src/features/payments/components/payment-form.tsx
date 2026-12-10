import { useMemo, useState } from 'react'
import { ErrorState, Money } from '@/components/common'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { isUnderTag, PAYMENT_KINDS, type Account } from '@/domain/accounting'
import { AccountSelectField, useAccountsIndex } from '@/features/accounts'
import { CaseSelectField } from '@/features/cases'
import { ClientSelectField, useClientsIndex } from '@/features/clients'
import { useClientSummaries } from '@/features/journal'
import { todayISO } from '@/lib/dates'
import { fils } from '@/lib/money'
import { PAYMENT_METHOD_OPTIONS } from '@/lib/payment-methods'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useCreatePayment } from '../hooks/use-payments'
import {
  paymentFormSchema,
  toPaymentInput,
  type PaymentFormValues,
} from '../schemas/payment-schema'
import { PAYMENT_KIND_COPY, type PaymentKind, type PaymentVoucher } from '../types'
import { t } from '@/lib/i18n'

interface PaymentFormProps {
  defaults?: { kind?: PaymentKind; clientId?: Id; caseId?: Id; debitAccountId?: Id; payee?: string }
  onSaved: (voucher: PaymentVoucher) => void
  onCancel: () => void
}

/** Waits for the chart of accounts so default accounts are computed from loaded data. */
export function PaymentForm(props: PaymentFormProps) {
  const accounts = useAccountsIndex()
  if (accounts.isPending) return <Skeleton className="h-96 w-full" />
  if (accounts.isError)
    return <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
  return <PaymentFormBody {...props} />
}

function PaymentFormBody({ defaults, onSaved, onCancel }: PaymentFormProps) {
  const create = useCreatePayment()
  const { accounts, byId } = useAccountsIndex()
  const { byId: clients } = useClientsIndex()
  const { summaries } = useClientSummaries()
  const [serverError, setServerError] = useState<unknown>(null)

  const firstUnder = (tag: 'bank' | 'cash' | 'trust_bank') =>
    accounts
      .filter((a) => !a.isGroup && a.isActive && isUnderTag(a, byId, tag))
      .sort((a, b) => a.code.localeCompare(b.code))[0]?.id ?? ''
  const defaultPayFrom = (kind: PaymentKind, method: string) =>
    PAYMENT_KIND_COPY[kind].trust
      ? firstUnder('trust_bank')
      : method === 'cash'
        ? firstUnder('cash')
        : firstUnder('bank')

  const kind = defaults?.kind ?? 'office_expense'
  const defaultValues: PaymentFormValues = {
    kind,
    payee: defaults?.payee ?? '',
    date: todayISO(),
    method: 'bank_transfer',
    payFromAccountId: defaultPayFrom(kind, 'bank_transfer'),
    debitAccountId: defaults?.debitAccountId ?? '',
    vatAmount: null,
    clientId: defaults?.clientId ?? '',
    caseId: defaults?.caseId ?? '',
    amount: null,
    chequeNumber: '',
    chequeBank: '',
    chequeDueDate: '',
    reference: '',
    memo: '',
  }

  const form = useAppForm({
    defaultValues,
    validators: {
      onChange: paymentFormSchema,
      // Friendly early check; the repository enforces the same rule on posting.
      onSubmit: ({ value }) => {
        if (!PAYMENT_KIND_COPY[value.kind].trust || !value.clientId) return undefined
        const available = summaries?.get(value.clientId)?.trust ?? 0
        if ((value.amount ?? 0) > available)
          return {
            fields: {
              amount: t(
                'المبلغ أكبر من رصيد أمانة الموكل المتاح',
                "The amount exceeds the client's available trust balance",
              ),
            },
          }
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        onSaved(await create.mutateAsync(toPaymentInput(paymentFormSchema.parse(value))))
      } catch (error) {
        setServerError(error)
      }
    },
  })

  const filters = useMemo(
    () => ({
      firmMoney: (a: Account) => isUnderTag(a, byId, 'bank') || isUnderTag(a, byId, 'cash'),
      trustBank: (a: Account) => isUnderTag(a, byId, 'trust_bank'),
      expense: (a: Account) => a.type === 'expense',
      partner: (a: Account) => isUnderTag(a, byId, 'partners_current'),
    }),
    [byId],
  )

  const fillPayee = (name: string | undefined) => {
    if (name && !form.getFieldValue('payee').trim()) form.setFieldValue('payee', name)
  }

  return (
    <form.AppForm>
      <form.Form className="space-y-6" preventEnterSubmit>
        <form.Field
          name="kind"
          listeners={{
            onChange: ({ value }) => {
              form.setFieldValue(
                'payFromAccountId',
                defaultPayFrom(value, form.getFieldValue('method')),
              )
              form.setFieldValue('debitAccountId', '')
              form.setFieldValue('vatAmount', null)
              if (value === 'partner_drawing') {
                form.setFieldValue('clientId', '')
                form.setFieldValue('caseId', '')
              }
            },
          }}
        >
          {(field) => (
            <div
              role="radiogroup"
              aria-label={t('نوع الصرف', 'Payment type')}
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
            >
              {PAYMENT_KINDS.map((value) => {
                const copy = PAYMENT_KIND_COPY[value]
                const checked = field.state.value === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => field.handleChange(value)}
                    className={cn(
                      'rounded-lg border p-3 text-start transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      checked
                        ? copy.trust
                          ? 'border-trust bg-trust/10'
                          : 'border-primary bg-primary/5'
                        : 'hover:bg-muted',
                    )}
                  >
                    <p className={cn('font-medium', copy.trust && 'text-trust')}>{t(copy.label)}</p>
                    <p className="text-xs text-muted-foreground">{t(copy.hint)}</p>
                  </button>
                )
              })}
            </div>
          )}
        </form.Field>

        <form.Subscribe selector={(s) => s.values.kind}>
          {(k) => {
            const copy = PAYMENT_KIND_COPY[k]
            return (
              <Card>
                <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {k !== 'partner_drawing' && (
                    <>
                      <form.AppField
                        name="clientId"
                        listeners={{
                          onChange: ({ value }) => {
                            form.setFieldValue('caseId', '')
                            if (form.getFieldValue('kind') === 'trust_refund')
                              fillPayee(clients.get(value)?.name)
                          },
                        }}
                        children={() => (
                          <ClientSelectField
                            label={
                              copy.needsClient
                                ? t('الموكل', 'Client')
                                : t(
                                    'الموكل (اختياري — لتحميل المصروف على قضية)',
                                    'Client (optional — to charge the expense to a case)',
                                  )
                            }
                            required={copy.needsClient}
                            className="lg:col-span-2"
                          />
                        )}
                      />
                      <form.Subscribe selector={(s) => s.values.clientId}>
                        {(clientId) => (
                          <form.AppField
                            name="caseId"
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
                    </>
                  )}

                  {k === 'office_expense' && (
                    <form.AppField
                      name="debitAccountId"
                      children={() => (
                        <AccountSelectField
                          label={t('حساب المصروف', 'Expense account')}
                          required
                          filter={filters.expense}
                          className="lg:col-span-2"
                        />
                      )}
                    />
                  )}
                  {k === 'partner_drawing' && (
                    <form.AppField
                      name="debitAccountId"
                      listeners={{ onChange: ({ value }) => fillPayee(byId.get(value)?.name) }}
                      children={() => (
                        <AccountSelectField
                          label={t('جاري الشريك', "Partner's current account")}
                          required
                          filter={filters.partner}
                          className="lg:col-span-2"
                        />
                      )}
                    />
                  )}

                  <form.AppField
                    name="payee"
                    children={(f) => (
                      <f.TextField
                        label={t('المستفيد', 'Payee')}
                        required
                        placeholder={
                          k.startsWith('court_fee')
                            ? t('مثال: محاكم دبي', 'e.g. Dubai Courts')
                            : undefined
                        }
                        className="lg:col-span-2"
                      />
                    )}
                  />
                  <form.AppField
                    name="date"
                    children={(f) => <f.DateField label={t('التاريخ', 'Date')} required />}
                  />
                  <form.AppField
                    name="method"
                    listeners={{
                      onChange: ({ value }) =>
                        form.setFieldValue(
                          'payFromAccountId',
                          defaultPayFrom(form.getFieldValue('kind'), value),
                        ),
                    }}
                    children={(f) => (
                      <f.SelectField
                        label={t('طريقة الدفع', 'Payment method')}
                        required
                        options={PAYMENT_METHOD_OPTIONS}
                      />
                    )}
                  />
                  <form.AppField
                    name="payFromAccountId"
                    children={() => (
                      <AccountSelectField
                        label={
                          copy.trust
                            ? t('يُصرف من بنك الأمانات', 'Paid from the trust bank account')
                            : t('يُصرف من', 'Paid from')
                        }
                        required
                        filter={copy.trust ? filters.trustBank : filters.firmMoney}
                        className="lg:col-span-2"
                      />
                    )}
                  />
                  <form.AppField
                    name="amount"
                    children={(f) => (
                      <f.MoneyField
                        label={t('المبلغ', 'Amount')}
                        required
                        description={
                          k === 'office_expense'
                            ? t('شامل الضريبة إن وجدت', 'Including VAT, if any')
                            : undefined
                        }
                      />
                    )}
                  />
                  {k === 'office_expense' && (
                    <form.AppField
                      name="vatAmount"
                      children={(f) => (
                        <f.MoneyField
                          label={t('ضريبة المدخلات', 'Input VAT')}
                          description={t(
                            'إن كانت فاتورة المورد ضريبية (قابلة للاسترداد)',
                            "If the supplier's invoice is a tax invoice (recoverable)",
                          )}
                        />
                      )}
                    />
                  )}
                  <form.Subscribe selector={(s) => s.values.method === 'cheque'}>
                    {(cheque) =>
                      cheque ? (
                        <>
                          <form.AppField
                            name="chequeNumber"
                            children={(f) => (
                              <f.TextField label={t('رقم الشيك', 'Cheque number')} required ltr />
                            )}
                          />
                          <form.AppField
                            name="chequeBank"
                            children={(f) => <f.TextField label={t('البنك', 'Bank')} required />}
                          />
                          <form.AppField
                            name="chequeDueDate"
                            children={(f) => (
                              <f.DateField
                                label={t('تاريخ استحقاق الشيك', 'Cheque due date')}
                                required
                              />
                            )}
                          />
                        </>
                      ) : null
                    }
                  </form.Subscribe>
                  <form.AppField
                    name="reference"
                    children={(f) => (
                      <f.TextField
                        label={t('المرجع', 'Reference')}
                        description={t(
                          'رقم إيصال المحكمة / فاتورة المورد',
                          'Court receipt / supplier invoice number',
                        )}
                      />
                    )}
                  />
                  <form.AppField
                    name="memo"
                    children={(f) => (
                      <f.TextField
                        label={t('البيان', 'Description')}
                        placeholder={t('مثال: رسوم قيد دعوى', 'e.g. Case filing fees')}
                        className="lg:col-span-3"
                      />
                    )}
                  />
                </CardContent>
              </Card>
            )
          }}
        </form.Subscribe>

        <form.Subscribe
          selector={(s) => [s.values.kind, s.values.clientId, s.values.amount] as const}
        >
          {([k, clientId, amount]) => {
            if (!clientId || !PAYMENT_KIND_COPY[k].needsClient) return null
            const s = summaries?.get(clientId)
            if (PAYMENT_KIND_COPY[k].trust) {
              const available = s?.trust ?? fils(0)
              const after = fils(available - (amount ?? 0))
              return (
                <p
                  className={cn(
                    'rounded-md border p-3 text-sm',
                    after < 0
                      ? 'border-destructive/40 bg-destructive/5'
                      : 'border-trust/30 bg-trust/5',
                  )}
                  aria-live="polite"
                >
                  {t('رصيد أمانة الموكل المتاح:', "Client's available trust balance:")}{' '}
                  <Money value={available} tone="trust" className="font-semibold" />{' '}
                  {t('— بعد الصرف:', '— after this payment:')}{' '}
                  <Money
                    value={after}
                    className={cn('font-semibold', after < 0 && 'text-destructive')}
                  />
                  {after < 0 && (
                    <span className="ms-2 text-destructive">
                      {t(
                        'لا يجوز أن يصبح رصيد الأمانة سالبًا.',
                        "The trust balance can't go negative.",
                      )}
                    </span>
                  )}
                </p>
              )
            }
            return (
              <p className="rounded-md border bg-muted/40 p-3 text-sm" aria-live="polite">
                {t('المستحق حاليًا على الموكل:', 'Currently owed by the client:')}{' '}
                <Money value={s?.receivable ?? fils(0)} className="font-semibold" />{' '}
                {t(
                  '— يزيد بمبلغ هذه الرسوم ويُحصّل لاحقًا بسند قبض.',
                  '— increases by these fees and is collected later with a receipt voucher.',
                )}
              </p>
            )
          }}
        </form.Subscribe>

        <FormAlert error={serverError} />

        <div className="flex flex-wrap items-center gap-2">
          <form.SubmitButton pendingLabel={t('جارٍ الترحيل…', 'Posting…')}>
            {t('تسجيل وترحيل السند', 'Record and post voucher')}
          </form.SubmitButton>
          <Button variant="ghost" onClick={onCancel}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <p className="ms-auto text-xs text-muted-foreground">
            {t(
              'يأخذ السند رقمًا تسلسليًا ويُرحّل قيده فورًا. التصحيح يكون بإلغاء السند (قيد عكسي).',
              'The voucher gets a sequential number and its entry is posted immediately. To correct it, cancel the voucher (reversal entry).',
            )}
          </p>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
