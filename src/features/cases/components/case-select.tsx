import { useMemo } from 'react'
import { Combobox, FieldShell, useFieldContext, type BaseFieldProps } from '@/components/form'
import type { Id, Option } from '@/types'
import { useCasesIndex } from '../hooks/use-cases'
import { CASE_STATUS_MAP, CASE_TYPE_LABELS } from '../types'
import { t } from '@/lib/i18n'

export interface CaseSelectProps {
  value: string | null
  onValueChange: (value: string | null) => void
  onBlur?: () => void
  /** Only cases of this client. Without a client the picker is disabled. */
  clientId?: Id | null
  /** Require a client before choosing (default true). */
  requireClient?: boolean
  placeholder?: string
  id?: string
  className?: string
  disabled?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
}

export function CaseSelect({
  clientId,
  requireClient = true,
  placeholder,
  disabled,
  ...props
}: CaseSelectProps) {
  const { cases, isPending } = useCasesIndex()
  const options = useMemo<Option[]>(
    () =>
      cases
        .filter((k) => !clientId || k.clientId === clientId)
        .map((k) => ({
          value: k.id,
          label: `${k.fileNo} — ${k.title}`,
          description: `${t(CASE_TYPE_LABELS[k.type])} · ${t(CASE_STATUS_MAP[k.status].label)}${k.courtCaseNo ? ` · ${k.courtCaseNo}` : ''}`,
        })),
    [cases, clientId],
  )
  const blocked = requireClient && !clientId
  return (
    <Combobox
      {...props}
      options={options}
      loading={isPending}
      disabled={disabled || blocked}
      placeholder={
        blocked
          ? t('اختر الموكل أولًا', 'Choose the client first')
          : (placeholder ?? t('اختر القضية (اختياري)', 'Choose a case (optional)'))
      }
      searchPlaceholder={t('ابحث برقم الملف أو الموضوع…', 'Search file number or subject…')}
      emptyText={t('لا توجد قضايا لهذا الموكل', 'No cases for this client')}
    />
  )
}

/** TanStack Form field: value is the case id ('' when empty). */
export function CaseSelectField({
  clientId,
  requireClient,
  placeholder,
  ...shell
}: BaseFieldProps & Pick<CaseSelectProps, 'clientId' | 'requireClient' | 'placeholder'>) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <CaseSelect
          {...a11y}
          clientId={clientId}
          requireClient={requireClient}
          placeholder={placeholder}
          value={field.state.value || null}
          onValueChange={(v) => field.handleChange(v ?? '')}
          onBlur={field.handleBlur}
        />
      )}
    </FieldShell>
  )
}
