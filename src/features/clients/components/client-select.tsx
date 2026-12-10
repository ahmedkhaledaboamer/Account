import { useMemo } from 'react'
import { Combobox, FieldShell, useFieldContext, type BaseFieldProps } from '@/components/form'
import type { Option } from '@/types'
import { useClientsIndex } from '../hooks/use-clients'
import type { Client } from '../types'
import { displayName, getLang, t } from '@/lib/i18n'

export interface ClientSelectProps {
  value: string | null
  onValueChange: (value: string | null) => void
  onBlur?: () => void
  /** Include deactivated clients (e.g. for filters on historical data). */
  includeInactive?: boolean
  filter?: (client: Client) => boolean
  placeholder?: string
  id?: string
  className?: string
  disabled?: boolean
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
}

/** Searchable client picker (by name, code, phone or ID number). */
export function ClientSelect({
  includeInactive = false,
  filter,
  placeholder = t('اختر الموكل', 'Choose a client'),
  ...props
}: ClientSelectProps) {
  const { clients, isPending } = useClientsIndex()
  const options = useMemo<Option[]>(
    () =>
      clients
        .filter(
          (c) => (includeInactive || c.isActive || c.id === props.value) && (!filter || filter(c)),
        )
        .sort((a, b) => displayName(a).localeCompare(displayName(b), getLang()))
        .map((c) => ({
          value: c.id,
          label: t(
            `${c.name}${c.isActive ? '' : ' (موقوف)'}`,
            `${c.nameEn || c.name}${c.isActive ? '' : ' (inactive)'}`,
          ),
          description: [c.code, c.phone, c.idNumber].filter(Boolean).join(' · '),
        })),
    [clients, includeInactive, filter, props.value],
  )
  return (
    <Combobox
      {...props}
      options={options}
      loading={isPending}
      placeholder={placeholder}
      searchPlaceholder={t('ابحث بالاسم أو الكود أو الهاتف…', 'Search name, code or phone…')}
      emptyText={t('لا يوجد موكل مطابق', 'No matching client')}
    />
  )
}

/** TanStack Form field: value is the client id ('' when empty). */
export function ClientSelectField({
  includeInactive,
  filter,
  placeholder,
  disabled,
  ...shell
}: BaseFieldProps &
  Pick<ClientSelectProps, 'includeInactive' | 'filter' | 'placeholder' | 'disabled'>) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <ClientSelect
          {...a11y}
          includeInactive={includeInactive}
          filter={filter}
          placeholder={placeholder}
          disabled={disabled}
          value={field.state.value || null}
          onValueChange={(v) => field.handleChange(v ?? '')}
          onBlur={field.handleBlur}
        />
      )}
    </FieldShell>
  )
}
