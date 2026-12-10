import { useMemo, useState } from 'react'
import { ArrowDownToLineIcon, ArrowUpFromLineIcon, HandCoinsIcon, UndoIcon } from 'lucide-react'
import { Money } from '@/components/common'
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
import {
  isUnderTag,
  TRUST_TRANSACTION_KINDS,
  type Account,
  type TrustTransactionKind,
} from '@/domain/accounting'
import { AccountSelectField, useAccountsIndex } from '@/features/accounts'
import { CaseSelectField } from '@/features/cases'
import { ClientSelectField } from '@/features/clients'
import { useClientSummaries } from '@/features/journal'
import { todayISO } from '@/lib/dates'
import { fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { useRecordTrustTransaction } from '../hooks/use-trust'
import { toTrustInput, trustFormSchema, type TrustFormValues } from '../schemas/trust-schema'
import { TRUST_KIND_COPY } from '../types'
import { t } from '@/lib/i18n'

export type TrustDialogState = { kind: TrustTransactionKind; clientId?: Id; caseId?: Id } | null

interface TrustTransactionDialogProps {
  state: TrustDialogState
  onClose: () => void
}

const KIND_ICONS = {
  deposit: ArrowDownToLineIcon,
  disbursement: ArrowUpFromLineIcon,
  refund: UndoIcon,
  apply_to_fees: HandCoinsIcon,
} satisfies Record<TrustTransactionKind, unknown>

export function TrustTransactionDialog({ state, onClose }: TrustTransactionDialogProps) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {state && (
          <TrustForm key={`${state.kind}-${state.clientId ?? ''}`} state={state} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function TrustForm({
  state,
  onDone,
}: {
  state: NonNullable<TrustDialogState>
  onDone: () => void
}) {
  const record = useRecordTrustTransaction()
  const { summaries } = useClientSummaries()
  const { accounts, byId } = useAccountsIndex()
  const [serverError, setServerError] = useState<unknown>(null)

  const isTrustBank = useMemo(() => (a: Account) => isUnderTag(a, byId, 'trust_bank'), [byId])
  const isFirmMoney = useMemo(
    () => (a: Account) => isUnderTag(a, byId, 'bank') || isUnderTag(a, byId, 'cash'),
    [byId],
  )
  const defaultTrustAccount =
    accounts
      .filter((a) => !a.isGroup && a.isActive && isTrustBank(a))
      .sort((a, b) => a.code.localeCompare(b.code))[0]?.id ?? ''

  const defaultValues: TrustFormValues = {
    kind: state.kind,
    clientId: state.clientId ?? '',
    caseId: state.caseId ?? '',
    date: todayISO(),
    amount: null,
    trustAccountId: defaultTrustAccount,
    firmAccountId: '',
    memo: '',
    reference: '',
  }

  const form = useAppForm({
    defaultValues,
    validators: {
      onChange: trustFormSchema,
      // Client-side mirror of the server rules, for instant feedback.
      onSubmit: ({ value }) => {
        const copy = TRUST_KIND_COPY[value.kind as TrustTransactionKind]
        const s = summaries?.get(value.clientId)
        const amount = value.amount ?? 0
        if (copy.outflow && amount > (s?.trust ?? 0))
          return {
            fields: {
              amount: t(
                'المبلغ أكبر من رصيد أمانة الموكل المتاح',
                "The amount exceeds the client's available trust balance",
              ),
            },
          }
        if (value.kind === 'apply_to_fees' && amount > Math.max(s?.receivable ?? 0, 0))
          return {
            fields: {
              amount: t(
                'المبلغ أكبر من الأتعاب المستحقة على الموكل',
                'The amount exceeds the fees the client owes',
              ),
            },
          }
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        await record.mutateAsync(toTrustInput(trustFormSchema.parse(value)))
        onDone()
      } catch (error) {
        setServerError(error)
      }
    },
  })

  return (
    <form.AppForm>
      <form.Form className="space-y-5">
        <form.Subscribe selector={(s) => s.values.kind as TrustTransactionKind}>
          {(kind) => (
            <DialogHeader>
              <DialogTitle>{t(TRUST_KIND_COPY[kind].title)}</DialogTitle>
              <DialogDescription>{t(TRUST_KIND_COPY[kind].description)}</DialogDescription>
            </DialogHeader>
          )}
        </form.Subscribe>

        <form.Field name="kind">
          {(field) => (
            <div
              role="radiogroup"
              aria-label={t('نوع الحركة', 'Transaction type')}
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {TRUST_TRANSACTION_KINDS.map((k) => {
                const Icon = KIND_ICONS[k]
                const active = field.state.value === k
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => field.handleChange(k)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-md border p-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      active ? 'border-trust bg-trust/10 text-trust' : 'hover:bg-muted',
                    )}
                  >
                    <Icon className="size-4" />
                    {t(TRUST_KIND_COPY[k].label)}
                  </button>
                )
              })}
            </div>
          )}
        </form.Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField
            name="clientId"
            listeners={{ onChange: () => form.setFieldValue('caseId', '') }}
            children={() => (
              <ClientSelectField label={t('الموكل', 'Client')} required className="sm:col-span-2" />
            )}
          />
          <form.Subscribe selector={(s) => s.values.clientId}>
            {(clientId) => {
              const s = clientId ? summaries?.get(clientId) : undefined
              return clientId ? (
                <div className="grid grid-cols-2 gap-3 rounded-md border border-trust/30 bg-trust/5 p-3 text-sm sm:col-span-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t('رصيد الأمانة المتاح', 'Available trust balance')}
                    </p>
                    <Money
                      value={s?.trust ?? fils(0)}
                      tone="trust"
                      className="text-lg font-semibold"
                    />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t('أتعاب مستحقة على الموكل', 'Fees owed by the client')}
                    </p>
                    <Money value={s?.receivable ?? fils(0)} className="text-lg font-semibold" />
                  </div>
                </div>
              ) : null
            }}
          </form.Subscribe>
          <form.Subscribe selector={(s) => s.values.clientId}>
            {(clientId) => (
              <form.AppField
                name="caseId"
                children={() => (
                  <CaseSelectField label={t('القضية', 'Case')} clientId={clientId || null} />
                )}
              />
            )}
          </form.Subscribe>
          <form.AppField
            name="date"
            children={(f) => <f.DateField label={t('التاريخ', 'Date')} required />}
          />
          <form.AppField
            name="amount"
            children={(f) => <f.MoneyField label={t('المبلغ', 'Amount')} required />}
          />
          <form.AppField
            name="trustAccountId"
            children={() => (
              <AccountSelectField
                label={t('حساب الأمانات', 'Trust account')}
                required
                filter={isTrustBank}
                description={t(
                  'الحساب البنكي المنفصل لأموال الموكلين',
                  'The separate bank account for client money',
                )}
              />
            )}
          />
          <form.Subscribe selector={(s) => s.values.kind}>
            {(kind) =>
              kind === 'apply_to_fees' ? (
                <form.AppField
                  name="firmAccountId"
                  children={() => (
                    <AccountSelectField
                      label={t('حساب المكتب المستلم', 'Receiving firm account')}
                      required
                      filter={isFirmMoney}
                      description={t('بنك أو صندوق المكتب', 'Firm bank or cash account')}
                    />
                  )}
                />
              ) : null
            }
          </form.Subscribe>
          <form.AppField
            name="reference"
            children={(f) => (
              <f.TextField
                label={t('المرجع', 'Reference')}
                description={t(
                  'رقم إيصال المحكمة / الحوالة / الشيك',
                  'Court receipt / transfer / cheque number',
                )}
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
                className="sm:col-span-2"
              />
            )}
          />
        </div>

        <FormAlert error={serverError} />

        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <form.Subscribe selector={(s) => s.values.kind as TrustTransactionKind}>
            {(kind) => (
              <form.SubmitButton>
                {t('تسجيل وترحيل —', 'Record and post —')} {t(TRUST_KIND_COPY[kind].label)}
              </form.SubmitButton>
            )}
          </form.Subscribe>
        </DialogFooter>
      </form.Form>
    </form.AppForm>
  )
}
