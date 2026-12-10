import { useEffect, useMemo, useRef, useState } from 'react'
import { WandSparklesIcon } from 'lucide-react'
import { DateText, ErrorState, Money } from '@/components/common'
import { FormAlert, MoneyInput, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { isUnderTag, type Account } from '@/domain/accounting'
import { AccountSelectField, useAccountsIndex } from '@/features/accounts'
import { CaseSelectField } from '@/features/cases'
import { ClientSelectField } from '@/features/clients'
import { useOpenInvoices } from '@/features/invoices'
import { useClientSummaries } from '@/features/journal'
import { todayISO } from '@/lib/dates'
import { fils, sum, type Fils } from '@/lib/money'
import { PAYMENT_METHOD_OPTIONS } from '@/lib/payment-methods'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useCreateReceipt } from '../hooks/use-receipts'
import {
  receiptFormSchema,
  toReceiptInput,
  type ReceiptFormValues,
} from '../schemas/receipt-schema'
import type { Receipt } from '../types'
import { t } from '@/lib/i18n'

interface ReceiptFormProps {
  defaults?: { clientId?: Id; invoiceId?: Id; purpose?: 'fees' | 'trust' }
  onSaved: (receipt: Receipt) => void
  onCancel: () => void
}

/** Waits for the chart of accounts so default accounts are computed from loaded data. */
export function ReceiptForm(props: ReceiptFormProps) {
  const accounts = useAccountsIndex()
  if (accounts.isPending) return <Skeleton className="h-96 w-full" />
  if (accounts.isError)
    return <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
  return <ReceiptFormBody {...props} />
}

function ReceiptFormBody({ defaults, onSaved, onCancel }: ReceiptFormProps) {
  const create = useCreateReceipt()
  const { accounts, byId } = useAccountsIndex()
  const { summaries } = useClientSummaries()
  const [serverError, setServerError] = useState<unknown>(null)

  const firstUnder = (tag: 'bank' | 'cash' | 'trust_bank') =>
    accounts
      .filter((a) => !a.isGroup && a.isActive && isUnderTag(a, byId, tag))
      .sort((a, b) => a.code.localeCompare(b.code))[0]?.id ?? ''
  const defaultAccount = (purpose: 'fees' | 'trust', method: string) =>
    purpose === 'trust'
      ? firstUnder('trust_bank')
      : method === 'cash'
        ? firstUnder('cash')
        : firstUnder('bank')

  const purpose = defaults?.purpose ?? 'fees'
  const defaultValues: ReceiptFormValues = {
    purpose,
    clientId: defaults?.clientId ?? '',
    caseId: '',
    date: todayISO(),
    method: 'bank_transfer',
    depositAccountId: defaultAccount(purpose, 'bank_transfer'),
    amount: null,
    chequeNumber: '',
    chequeBank: '',
    chequeDueDate: '',
    reference: '',
    memo: '',
    allocations: {},
  }

  const form = useAppForm({
    defaultValues,
    validators: { onChange: receiptFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        onSaved(await create.mutateAsync(toReceiptInput(receiptFormSchema.parse(value))))
      } catch (error) {
        setServerError(error)
      }
    },
  })

  const isFirmMoney = useMemo(
    () => (a: Account) => isUnderTag(a, byId, 'bank') || isUnderTag(a, byId, 'cash'),
    [byId],
  )
  const isTrustBank = useMemo(() => (a: Account) => isUnderTag(a, byId, 'trust_bank'), [byId])

  return (
    <form.AppForm>
      <form.Form className="space-y-6" preventEnterSubmit>
        <form.Field
          name="purpose"
          listeners={{
            onChange: ({ value }) => {
              form.setFieldValue(
                'depositAccountId',
                defaultAccount(value, form.getFieldValue('method')),
              )
              form.setFieldValue('allocations', {})
            },
          }}
        >
          {(field) => (
            <div
              role="radiogroup"
              aria-label={t('نوع القبض', 'Receipt type')}
              className="grid gap-3 sm:grid-cols-2"
            >
              {(
                [
                  [
                    'fees',
                    t('سداد أتعاب', 'Fee payment'),
                    t(
                      'يُحصّل في بنك أو صندوق المكتب ويُخصم من الأتعاب المستحقة على الموكل.',
                      'Collected into a firm bank or cash account and deducted from the fees the client owes.',
                    ),
                  ],
                  [
                    'trust',
                    t('إيداع أمانة', 'Trust deposit'),
                    t(
                      'أموال للموكل يحتفظ بها المكتب لمصروفات القضية — تُودع في حساب الأمانات المنفصل.',
                      'Client money the firm holds for case expenses — deposited into the separate trust account.',
                    ),
                  ],
                ] as const
              ).map(([value, label, hint]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={field.state.value === value}
                  onClick={() => field.handleChange(value)}
                  className={cn(
                    'rounded-lg border p-3 text-start transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    field.state.value === value
                      ? value === 'trust'
                        ? 'border-trust bg-trust/10'
                        : 'border-primary bg-primary/5'
                      : 'hover:bg-muted',
                  )}
                >
                  <p className={cn('font-medium', value === 'trust' && 'text-trust')}>{label}</p>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                </button>
              ))}
            </div>
          )}
        </form.Field>

        <Card>
          <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <form.AppField
              name="clientId"
              listeners={{
                onChange: () => {
                  form.setFieldValue('caseId', '')
                  form.setFieldValue('allocations', {})
                },
              }}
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
              name="date"
              children={(f) => <f.DateField label={t('التاريخ', 'Date')} required />}
            />
            <form.AppField
              name="method"
              listeners={{
                onChange: ({ value }) =>
                  form.setFieldValue(
                    'depositAccountId',
                    defaultAccount(form.getFieldValue('purpose'), value),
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
            <form.Subscribe selector={(s) => s.values.purpose}>
              {(p) => (
                <form.AppField
                  name="depositAccountId"
                  children={() => (
                    <AccountSelectField
                      label={
                        p === 'trust'
                          ? t('حساب بنك الأمانات', 'Trust bank account')
                          : t('أُودع في', 'Deposited to')
                      }
                      required
                      filter={p === 'trust' ? isTrustBank : isFirmMoney}
                    />
                  )}
                />
              )}
            </form.Subscribe>
            <form.AppField
              name="amount"
              children={(f) => (
                <f.MoneyField label={t('المبلغ المستلم', 'Amount received')} required />
              )}
            />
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
                      children={(f) => (
                        <f.TextField label={t('البنك المسحوب عليه', 'Drawee bank')} required />
                      )}
                    />
                    <form.AppField
                      name="chequeDueDate"
                      children={(f) => (
                        <f.DateField label={t('تاريخ استحقاق الشيك', 'Cheque due date')} required />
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
                  description={t('رقم الحوالة / الإيصال', 'Transfer / receipt number')}
                />
              )}
            />
            <form.AppField
              name="memo"
              children={(f) => (
                <f.TextField
                  label={t('البيان', 'Description')}
                  placeholder={t(
                    'يُملأ تلقائيًا إن تُرك فارغًا',
                    'Filled in automatically if left empty',
                  )}
                  className="lg:col-span-2"
                />
              )}
            />
          </CardContent>
        </Card>

        <form.Subscribe
          selector={(s) => [s.values.purpose, s.values.clientId, s.values.amount] as const}
        >
          {([p, clientId, amount]) =>
            p === 'fees' ? (
              clientId ? (
                <form.Field name="allocations">
                  {(field) => (
                    <AllocationTable
                      clientId={clientId}
                      amount={(amount ?? 0) as Fils}
                      value={field.state.value}
                      onChange={(next) => field.handleChange(next)}
                      preselectInvoiceId={defaults?.invoiceId}
                      onPreselect={(balance) => {
                        if (!form.getFieldValue('amount')) form.setFieldValue('amount', balance)
                      }}
                    />
                  )}
                </form.Field>
              ) : null
            ) : clientId ? (
              <p className="rounded-md border border-trust/30 bg-trust/5 p-3 text-sm">
                {t('رصيد أمانة الموكل الحالي:', "Client's current trust balance:")}{' '}
                <Money
                  value={summaries?.get(clientId)?.trust ?? fils(0)}
                  tone="trust"
                  className="font-semibold"
                />{' '}
                {t('— يزيد بمبلغ هذا الإيداع.', '— increases by this deposit.')}
              </p>
            ) : null
          }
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

function AllocationTable({
  clientId,
  amount,
  value,
  onChange,
  preselectInvoiceId,
  onPreselect,
}: {
  clientId: Id
  amount: Fils
  value: Record<string, Fils | null>
  onChange: (next: Record<string, Fils | null>) => void
  preselectInvoiceId?: Id
  onPreselect: (balance: Fils) => void
}) {
  const query = useOpenInvoices(clientId)
  const preselected = useRef(false)
  const invoices = query.data ?? []
  // Coming from an invoice ("تسجيل سند قبض"): allocate its full balance once.
  useEffect(() => {
    if (preselected.current || !preselectInvoiceId || !query.data) return
    preselected.current = true
    const inv = query.data.find((i) => i.id === preselectInvoiceId)
    if (inv) {
      onChange({ [inv.id]: inv.balance })
      onPreselect(inv.balance)
    }
  }, [query.data, preselectInvoiceId, onChange, onPreselect])
  const allocated = sum(Object.values(value).map((a) => (a ?? 0) as Fils))
  const onAccount = fils(Math.max(amount - allocated, 0))

  const autoAllocate = () => {
    let left: number = amount
    const next: Record<string, Fils | null> = {}
    for (const inv of invoices) {
      const take = Math.min(left, inv.balance)
      next[inv.id] = take > 0 ? fils(take) : null
      left -= Math.max(take, 0)
    }
    onChange(next)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">
          {t('تخصيص المبلغ على الفواتير المستحقة', 'Allocate the amount to outstanding invoices')}
        </CardTitle>
        <Button
          size="sm"
          variant="outline"
          disabled={!amount || invoices.length === 0}
          onClick={autoAllocate}
        >
          <WandSparklesIcon />
          {t('توزيع تلقائي (الأقدم أولًا)', 'Auto-allocate (oldest first)')}
        </Button>
      </CardHeader>
      <CardContent>
        {query.isPending ? (
          <Skeleton className="h-24" />
        ) : invoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t(
              'لا توجد فواتير مستحقة على هذا الموكل — سيُسجل المبلغ دفعةً تحت الحساب.',
              'This client has no outstanding invoices — the amount will be recorded as a payment on account.',
            )}
          </p>
        ) : (
          <table className="w-full text-sm">
            <caption className="sr-only">{t('الفواتير المستحقة', 'Outstanding invoices')}</caption>
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 text-start font-medium">{t('الفاتورة', 'Invoice')}</th>
                <th className="py-2 text-start font-medium">{t('الاستحقاق', 'Due')}</th>
                <th className="py-2 text-end font-medium">{t('الإجمالي', 'Total')}</th>
                <th className="py-2 text-end font-medium">{t('المتبقي', 'Balance due')}</th>
                <th className="w-44 py-2 text-end font-medium">
                  {t('المبلغ المخصص', 'Allocated amount')}
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const v = value[inv.id] ?? null
                const over = (v ?? 0) > inv.balance
                return (
                  <tr key={inv.id} className="border-b last:border-0">
                    <td className="num py-2 font-mono text-xs">{inv.number}</td>
                    <td className="py-2">
                      <DateText value={inv.dueDate} />
                    </td>
                    <td className="py-2 text-end">
                      <Money value={inv.totals.total} />
                    </td>
                    <td className="py-2 text-end">
                      <Money value={inv.balance} className="font-medium" />
                    </td>
                    <td className="py-2">
                      <MoneyInput
                        aria-label={t(
                          `المبلغ المخصص للفاتورة ${inv.number ?? ''}`,
                          `Amount allocated to invoice ${inv.number ?? ''}`,
                        )}
                        value={v}
                        onValueChange={(a) => onChange({ ...value, [inv.id]: a })}
                        aria-invalid={over}
                      />
                      {over && (
                        <p className="mt-1 text-xs text-destructive">
                          {t('أكبر من المتبقي', 'More than the balance due')}
                        </p>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
        <dl className="mt-3 flex flex-wrap justify-end gap-x-8 gap-y-1 text-sm" aria-live="polite">
          <div className="flex gap-2">
            <dt className="text-muted-foreground">
              {t('المخصص للفواتير', 'Allocated to invoices')}
            </dt>
            <dd>
              <Money value={allocated} />
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted-foreground">{t('دفعة تحت الحساب', 'Payment on account')}</dt>
            <dd>
              <Money value={onAccount} />
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
