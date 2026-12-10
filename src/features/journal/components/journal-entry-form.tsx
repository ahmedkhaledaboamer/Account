import { useState } from 'react'
import { PlusIcon, Trash2Icon } from 'lucide-react'
import { Money } from '@/components/common'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { entryTotals, isUnderTag } from '@/domain/accounting'
import { AccountSelectField, useAccountsIndex } from '@/features/accounts'
import { CaseSelectField } from '@/features/cases'
import { ClientSelectField } from '@/features/clients'
import { todayISO } from '@/lib/dates'
import { fils, type Fils } from '@/lib/money'
import { cn, createId } from '@/lib/utils'
import {
  useCreateAndPost,
  useCreateDraft,
  usePostEntry,
  useUpdateDraft,
} from '../hooks/use-journal'
import {
  entryFormSchema,
  toEntryInput,
  type EntryFormValues,
  type EntryLineValues,
} from '../schemas/entry-schema'
import type { JournalEntry } from '../types'
import { t } from '@/lib/i18n'

const emptyLine = (): EntryLineValues => ({
  uid: createId('ln'),
  accountId: '',
  debit: null,
  credit: null,
  memo: '',
  clientId: '',
  caseId: '',
})

function toFormValues(entry?: JournalEntry): EntryFormValues {
  if (!entry)
    return { date: todayISO(), memo: '', reference: '', lines: [emptyLine(), emptyLine()] }
  return {
    date: entry.date,
    memo: entry.memo,
    reference: entry.reference ?? '',
    lines: entry.lines.map((l) => ({
      uid: l.id,
      accountId: l.accountId,
      debit: l.debit > 0 ? l.debit : null,
      credit: l.credit > 0 ? l.credit : null,
      memo: l.memo ?? '',
      clientId: l.clientId ?? '',
      caseId: l.caseId ?? '',
    })),
  }
}

const LINE_GRID = 'md:grid-cols-[minmax(14rem,2fr)_minmax(8rem,1.3fr)_9.5rem_9.5rem_2.25rem]'

interface JournalEntryFormProps {
  /** Draft being edited; omit to create a new entry. */
  entry?: JournalEntry
  onSaved: (entry: JournalEntry) => void
  onCancel: () => void
}

interface SubmitAction {
  action: 'post' | 'draft'
}

export function JournalEntryForm({ entry, onSaved, onCancel }: JournalEntryFormProps) {
  const createDraft = useCreateDraft()
  const updateDraft = useUpdateDraft()
  const createAndPost = useCreateAndPost()
  const postEntry = usePostEntry()
  const [serverError, setServerError] = useState<unknown>(null)
  const { byId: accountsById } = useAccountsIndex()
  /** Which sub-ledger dimensions a line on this account carries. */
  const dimensionKind = (accountId: string): 'trust' | 'receivable' | 'pl' | null => {
    const account = accountsById.get(accountId)
    if (!account) return null
    if (isUnderTag(account, accountsById, 'trust_liability')) return 'trust'
    if (isUnderTag(account, accountsById, 'receivables')) return 'receivable'
    if (account.type === 'revenue' || account.type === 'expense') return 'pl'
    return null
  }

  const form = useAppForm({
    defaultValues: toFormValues(entry),
    validators: { onChange: entryFormSchema },
    onSubmitMeta: { action: 'post' } as SubmitAction,
    onSubmit: async ({ value, meta }) => {
      setServerError(null)
      const input = toEntryInput(entryFormSchema.parse(value))
      if (meta.action === 'post' && !entryTotals(input.lines).isBalanced) {
        setServerError(
          new Error(
            t(
              'لا يمكن ترحيل قيد غير متوازن. يمكنك حفظه كمسودة.',
              "An unbalanced entry can't be posted. You can save it as a draft.",
            ),
          ),
        )
        return
      }
      try {
        let saved: JournalEntry
        if (entry) {
          saved = await updateDraft.mutateAsync({ id: entry.id, input })
          if (meta.action === 'post') saved = await postEntry.mutateAsync(entry.id)
        } else {
          saved =
            meta.action === 'post'
              ? await createAndPost.mutateAsync(input)
              : await createDraft.mutateAsync(input)
        }
        onSaved(saved)
      } catch (error) {
        setServerError(error)
      }
    },
  })

  return (
    <form.AppForm>
      <form.Form preventEnterSubmit>
        <Card>
          <CardContent className="grid gap-4 md:grid-cols-[12rem_1fr_12rem]">
            <form.AppField
              name="date"
              children={(f) => <f.DateField label={t('تاريخ القيد', 'Entry date')} required />}
            />
            <form.AppField
              name="memo"
              children={(f) => (
                <f.TextField label={t('البيان', 'Description')} required autoFocus={!entry} />
              )}
            />
            <form.AppField
              name="reference"
              children={(f) => (
                <f.TextField
                  label={t('المرجع', 'Reference')}
                  ltr
                  description={t(
                    'رقم مستند خارجي (اختياري)',
                    'External document number (optional)',
                  )}
                />
              )}
            />
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <div
            className={cn(
              'hidden gap-3 border-b bg-muted/40 px-4 py-2 text-sm font-medium text-muted-foreground md:grid',
              LINE_GRID,
            )}
            aria-hidden="true"
          >
            <span>{t('الحساب', 'Account')}</span>
            <span>{t('بيان السطر', 'Line description')}</span>
            <span className="text-end">{t('مدين', 'Debit')}</span>
            <span className="text-end">{t('دائن', 'Credit')}</span>
            <span />
          </div>

          <form.AppField name="lines" mode="array">
            {(linesField) => (
              <div role="list" aria-label={t('سطور القيد', 'Entry lines')} className="divide-y">
                {linesField.state.value.map((line, i) => (
                  <div
                    key={line.uid}
                    role="listitem"
                    className={cn('grid gap-3 px-4 py-3', LINE_GRID)}
                  >
                    <form.AppField
                      name={`lines[${i}].accountId`}
                      listeners={{
                        onChange: ({ value }) => {
                          if (!dimensionKind(value)) {
                            form.setFieldValue(`lines[${i}].clientId`, '')
                            form.setFieldValue(`lines[${i}].caseId`, '')
                          }
                        },
                      }}
                      children={() => (
                        <AccountSelectField
                          label={t(`حساب السطر ${i + 1}`, `Line ${i + 1} account`)}
                          hideLabel
                        />
                      )}
                    />
                    <form.AppField
                      name={`lines[${i}].memo`}
                      children={(f) => (
                        <f.TextField
                          label={t(`بيان السطر ${i + 1}`, `Line ${i + 1} description`)}
                          hideLabel
                          placeholder={t('بيان (اختياري)', 'Description (optional)')}
                        />
                      )}
                    />
                    <form.AppField
                      name={`lines[${i}].debit`}
                      listeners={{
                        onChange: ({ value }) => {
                          if (value) form.setFieldValue(`lines[${i}].credit`, null)
                        },
                      }}
                      children={(f) => (
                        <f.MoneyField
                          label={t(`مدين السطر ${i + 1}`, `Line ${i + 1} debit`)}
                          hideLabel
                          placeholder={t('مدين', 'Debit')}
                        />
                      )}
                    />
                    <form.AppField
                      name={`lines[${i}].credit`}
                      listeners={{
                        onChange: ({ value }) => {
                          if (value) form.setFieldValue(`lines[${i}].debit`, null)
                        },
                      }}
                      children={(f) => (
                        <f.MoneyField
                          label={t(`دائن السطر ${i + 1}`, `Line ${i + 1} credit`)}
                          hideLabel
                          placeholder={t('دائن', 'Credit')}
                        />
                      )}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      disabled={linesField.state.value.length <= 2}
                      onClick={() => linesField.removeValue(i)}
                      aria-label={t(`حذف السطر ${i + 1}`, `Delete line ${i + 1}`)}
                    >
                      <Trash2Icon />
                    </Button>
                    <form.Subscribe selector={(st) => st.values.lines[i]?.accountId ?? ''}>
                      {(accountId) => {
                        const kind = dimensionKind(accountId)
                        if (!kind) return null
                        return (
                          <div
                            className={cn(
                              'grid gap-3 rounded-md p-2 md:col-span-full md:grid-cols-2',
                              kind === 'trust' ? 'bg-trust/5 ring-1 ring-trust/30' : 'bg-muted/40',
                            )}
                          >
                            <form.AppField
                              name={`lines[${i}].clientId`}
                              listeners={{
                                onChange: () => form.setFieldValue(`lines[${i}].caseId`, ''),
                              }}
                              children={() => (
                                <ClientSelectField
                                  label={
                                    kind === 'trust'
                                      ? t('الموكل صاحب الأمانة', 'Client who owns the trust money')
                                      : t('الموكل', 'Client')
                                  }
                                  required={kind !== 'pl'}
                                  description={
                                    kind === 'trust'
                                      ? t(
                                          'إلزامي — رصيد أمانات كل موكل يُتابع منفصلًا',
                                          "Required — each client's trust balance is tracked separately",
                                        )
                                      : kind === 'receivable'
                                        ? t(
                                            'إلزامي — ليظهر في كشف حساب الموكل',
                                            "Required — so it appears on the client's statement",
                                          )
                                        : undefined
                                  }
                                  placeholder={
                                    kind === 'pl'
                                      ? t('ربط بموكل (اختياري)', 'Link to a client (optional)')
                                      : undefined
                                  }
                                />
                              )}
                            />
                            <form.Subscribe selector={(st) => st.values.lines[i]?.clientId ?? ''}>
                              {(clientId) => (
                                <form.AppField
                                  name={`lines[${i}].caseId`}
                                  children={() => (
                                    <CaseSelectField
                                      label={t('القضية', 'Case')}
                                      clientId={clientId || null}
                                    />
                                  )}
                                />
                              )}
                            </form.Subscribe>
                          </div>
                        )
                      }}
                    </form.Subscribe>
                  </div>
                ))}
                <div className="px-4 py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => linesField.pushValue(emptyLine())}
                  >
                    <PlusIcon />
                    {t('إضافة سطر', 'Add line')}
                  </Button>
                </div>
              </div>
            )}
          </form.AppField>

          <form.Subscribe selector={(s) => s.values.lines}>
            {(lines) => {
              const totals = entryTotals(
                lines.map((l) => ({
                  debit: (l.debit ?? 0) as Fils,
                  credit: (l.credit ?? 0) as Fils,
                })),
              )
              return (
                <div
                  className={cn(
                    'grid gap-3 border-t bg-muted/40 px-4 py-3 text-sm font-semibold',
                    LINE_GRID,
                  )}
                  aria-live="polite"
                >
                  <span className="md:col-span-2">
                    {t('الإجمالي', 'Total')}
                    {totals.difference !== 0 && (
                      <span className="ms-3 font-normal text-destructive">
                        {t('الفرق:', 'Difference:')}{' '}
                        <Money value={fils(Math.abs(totals.difference))} tone="none" />{' '}
                        {totals.difference > 0
                          ? t('(المدين أكبر)', '(debits higher)')
                          : t('(الدائن أكبر)', '(credits higher)')}
                      </span>
                    )}
                    {totals.isBalanced && (
                      <span className="ms-3 font-normal text-success">
                        {t('القيد متوازن ✓', 'Entry is balanced ✓')}
                      </span>
                    )}
                  </span>
                  <Money value={totals.debit} tone="none" className="text-end" />
                  <Money value={totals.credit} tone="none" className="text-end" />
                  <span />
                </div>
              )
            }}
          </form.Subscribe>
        </Card>

        <FormAlert error={serverError} />

        <div className="flex flex-wrap items-center gap-2">
          <form.Subscribe selector={(s) => s.values.lines}>
            {(lines) => {
              const balanced = entryTotals(
                lines.map((l) => ({
                  debit: (l.debit ?? 0) as Fils,
                  credit: (l.credit ?? 0) as Fils,
                })),
              ).isBalanced
              return (
                <form.SubmitButton
                  disabled={!balanced}
                  pendingLabel={t('جارٍ الترحيل…', 'Posting…')}
                >
                  {t('ترحيل القيد', 'Post entry')}
                </form.SubmitButton>
              )
            }}
          </form.Subscribe>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (
              <Button
                variant="secondary"
                disabled={submitting}
                onClick={() => void form.handleSubmit({ action: 'draft' })}
              >
                {t('حفظ كمسودة', 'Save as draft')}
              </Button>
            )}
          </form.Subscribe>
          <Button variant="ghost" onClick={onCancel}>
            {t('إلغاء', 'Cancel')}
          </Button>
          <p className="ms-auto text-xs text-muted-foreground">
            {t(
              'القيد المُرحّل لا يمكن تعديله — التصحيح يكون بقيد عكسي. (Ctrl+Enter للترحيل)',
              "A posted entry can't be edited — corrections are made with a reversal entry. (Ctrl+Enter to post)",
            )}
          </p>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
