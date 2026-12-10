/**
 * Field components bound to TanStack Form via `useFieldContext`.
 * Usage (inside `<form.AppForm>`):
 *   <form.AppField name="amount" children={(f) => <f.MoneyField label="المبلغ" required />} />
 */
import * as React from 'react'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { ISODate, Option } from '@/types'
import { Combobox, type ComboboxProps } from './combobox'
import { DatePicker } from './date-picker'
import { FieldShell, type BaseFieldProps } from './field-shell'
import { useFieldContext } from './form-context'
import { MoneyInput } from './money-input'
import { NumberInput } from './number-input'
import { t } from '@/lib/i18n'

// ---------------------------------------------------------------------------

interface TextFieldProps extends BaseFieldProps {
  placeholder?: string
  type?: 'text' | 'email' | 'tel' | 'url' | 'password'
  autoComplete?: string
  /** Force LTR for codes, emails, phone numbers, tax ids. */
  ltr?: boolean
  /** Arabic content (e.g. the Arabic name): keeps right-to-left typing in the English UI. */
  rtl?: boolean
  maxLength?: number
  autoFocus?: boolean
  /** Free-text with suggestions (native datalist). */
  suggestions?: readonly string[]
}

export function TextField({
  placeholder,
  type = 'text',
  autoComplete,
  ltr,
  rtl,
  maxLength,
  autoFocus,
  suggestions,
  ...shell
}: TextFieldProps) {
  const field = useFieldContext<string>()
  const listId = React.useId()
  return (
    <>
      <FieldShell {...shell}>
        {(a11y) => (
          <Input
            {...a11y}
            name={field.name}
            type={type}
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            placeholder={placeholder}
            autoComplete={autoComplete}
            maxLength={maxLength}
            autoFocus={autoFocus}
            list={suggestions ? listId : undefined}
            dir={ltr ? 'ltr' : rtl ? 'rtl' : undefined}
            lang={rtl ? 'ar' : undefined}
            className={cn(ltr && 'rtl:text-right', rtl && 'ltr:text-left')}
          />
        )}
      </FieldShell>
      {suggestions && (
        <datalist id={listId}>
          {suggestions.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      )}
    </>
  )
}

// ---------------------------------------------------------------------------

interface PasswordFieldProps extends BaseFieldProps {
  /** "current-password" to sign in, "new-password" when choosing one (lets managers suggest). */
  autoComplete?: 'current-password' | 'new-password'
  autoFocus?: boolean
}

/** Password input with a show/hide toggle (the value never leaves the form state). */
export function PasswordField({
  autoComplete = 'current-password',
  autoFocus,
  ...shell
}: PasswordFieldProps) {
  const field = useFieldContext<string>()
  const [visible, setVisible] = React.useState(false)
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <div className="relative">
          <Input
            {...a11y}
            name={field.name}
            type={visible ? 'text' : 'password'}
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
            onBlur={field.handleBlur}
            autoComplete={autoComplete}
            autoFocus={autoFocus}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="pe-10"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-pressed={visible}
            aria-label={
              visible
                ? t('إخفاء كلمة المرور', 'Hide password')
                : t('إظهار كلمة المرور', 'Show password')
            }
            className="absolute inset-y-0 end-0 flex w-10 items-center justify-center rounded-e-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {visible ? (
              <EyeOffIcon className="size-4" aria-hidden />
            ) : (
              <EyeIcon className="size-4" aria-hidden />
            )}
          </button>
        </div>
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface TextareaFieldProps extends BaseFieldProps {
  placeholder?: string
  rows?: number
  /** Force LTR for English text inside the Arabic UI. */
  ltr?: boolean
  /** Arabic content: keeps right-to-left typing in the English UI. */
  rtl?: boolean
}

export function TextareaField({ placeholder, rows = 3, ltr, rtl, ...shell }: TextareaFieldProps) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <Textarea
          {...a11y}
          name={field.name}
          rows={rows}
          value={field.state.value}
          onChange={(e) => field.handleChange(e.target.value)}
          onBlur={field.handleBlur}
          placeholder={placeholder}
          dir={ltr ? 'ltr' : rtl ? 'rtl' : undefined}
          lang={rtl ? 'ar' : undefined}
        />
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface NumberFieldProps extends BaseFieldProps {
  placeholder?: string
  decimal?: boolean
  allowNegative?: boolean
  suffix?: React.ReactNode
}

export function NumberField({
  placeholder,
  decimal,
  allowNegative,
  suffix,
  ...shell
}: NumberFieldProps) {
  const field = useFieldContext<number | null>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <div className="relative">
          <NumberInput
            {...a11y}
            name={field.name}
            value={field.state.value}
            onValueChange={field.handleChange}
            onBlur={field.handleBlur}
            placeholder={placeholder}
            decimal={decimal}
            allowNegative={allowNegative}
            className={cn(suffix ? 'pe-10' : undefined)}
          />
          {suffix && (
            <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {suffix}
            </span>
          )}
        </div>
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface MoneyFieldProps extends BaseFieldProps {
  placeholder?: string
  allowNegative?: boolean
}

export function MoneyField({ placeholder = '0.00', allowNegative, ...shell }: MoneyFieldProps) {
  const field = useFieldContext<Fils | null>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <MoneyInput
          {...a11y}
          name={field.name}
          value={field.state.value}
          onValueChange={field.handleChange}
          onBlur={field.handleBlur}
          placeholder={placeholder}
          allowNegative={allowNegative}
        />
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface SelectFieldProps extends BaseFieldProps {
  options: readonly Option[]
  placeholder?: string
}

export function SelectField({
  options,
  placeholder = t('اختر…', 'Select…'),
  ...shell
}: SelectFieldProps) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {({ id, ...a11y }) => (
        <Select
          name={field.name}
          value={field.state.value}
          onValueChange={(v) => {
            field.handleChange(v)
            field.handleBlur()
          }}
          onOpenChange={(open) => {
            if (!open) field.handleBlur()
          }}
        >
          <SelectTrigger id={id} {...a11y}>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
                {t(o.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface DateFieldProps extends BaseFieldProps {
  placeholder?: string
  minDate?: ISODate
  maxDate?: ISODate
  clearable?: boolean
}

/** Field value is an ISO date string, '' when empty. */
export function DateField({ placeholder, minDate, maxDate, clearable, ...shell }: DateFieldProps) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <DatePicker
          {...a11y}
          value={field.state.value}
          onValueChange={(v) => field.handleChange(v ?? '')}
          onBlur={field.handleBlur}
          placeholder={placeholder}
          minDate={minDate}
          maxDate={maxDate}
          clearable={clearable}
        />
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface ComboboxFieldProps
  extends
    BaseFieldProps,
    Pick<
      ComboboxProps,
      'options' | 'placeholder' | 'searchPlaceholder' | 'emptyText' | 'loading'
    > {}

/** Field value is the selected option value, '' when nothing selected. */
export function ComboboxField({
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  loading,
  ...shell
}: ComboboxFieldProps) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <Combobox
          {...a11y}
          options={options}
          value={field.state.value || null}
          onValueChange={(v) => field.handleChange(v ?? '')}
          onBlur={field.handleBlur}
          placeholder={placeholder}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          loading={loading}
        />
      )}
    </FieldShell>
  )
}

// ---------------------------------------------------------------------------

interface SwitchFieldProps {
  label: React.ReactNode
  description?: React.ReactNode
  className?: string
}

export function SwitchField({ label, description, className }: SwitchFieldProps) {
  const field = useFieldContext<boolean>()
  const id = `${field.name}-switch`
  return (
    <div className={cn('flex items-start justify-between gap-4 rounded-lg border p-3', className)}>
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <Switch
        id={id}
        checked={field.state.value}
        onCheckedChange={(checked) => {
          field.handleChange(checked)
          field.handleBlur()
        }}
      />
    </div>
  )
}

interface CheckboxFieldProps {
  label: React.ReactNode
  description?: React.ReactNode
  className?: string
}

/** A single inline checkbox, for short yes/no options such as "Keep me signed in". */
export function CheckboxField({ label, description, className }: CheckboxFieldProps) {
  const field = useFieldContext<boolean>()
  const id = `${field.name}-checkbox`
  const descriptionId = description ? `${id}-description` : undefined
  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <Checkbox
        id={id}
        checked={field.state.value}
        aria-describedby={descriptionId}
        onCheckedChange={(checked) => {
          field.handleChange(checked === true)
          field.handleBlur()
        }}
        className="mt-px"
      />
      <div className="grid gap-1">
        <Label htmlFor={id} className="font-normal">
          {label}
        </Label>
        {description && (
          <p id={descriptionId} className="text-xs text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  )
}
