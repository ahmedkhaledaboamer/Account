import * as React from 'react'
import { Label } from '@/components/ui/label'
import { toErrorMessages } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { useFieldContext } from './form-context'
import { t } from '@/lib/i18n'

export interface BaseFieldProps {
  label: React.ReactNode
  description?: React.ReactNode
  required?: boolean
  className?: string
  /** Keep the label for screen readers only (e.g. fields inside table rows). */
  hideLabel?: boolean
}

export interface ControlA11yProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  'aria-required': boolean | undefined
}

/**
 * Label + control + description + inline error, wired for a11y:
 * the control receives id / aria-invalid / aria-describedby.
 * Errors appear once the field was blurred or a submit was attempted.
 */
export function FieldShell({
  label,
  description,
  required,
  className,
  hideLabel,
  children,
}: BaseFieldProps & { children: (a11y: ControlA11yProps) => React.ReactNode }) {
  const field = useFieldContext<unknown>()
  const id = React.useId()
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`

  const { meta } = field.state
  const showErrors = (meta.isTouched && meta.isBlurred) || field.form.state.submissionAttempts > 0
  const errors = showErrors ? toErrorMessages(meta.errors) : []
  const invalid = errors.length > 0

  const describedBy = [description ? descriptionId : null, invalid ? errorId : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={cn('grid content-start gap-2', className)} data-invalid={invalid || undefined}>
      <Label htmlFor={id} className={cn(invalid && 'text-destructive', hideLabel && 'sr-only')}>
        {label}
        {required && (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {children({
        id,
        'aria-invalid': invalid,
        'aria-describedby': describedBy || undefined,
        'aria-required': required || undefined,
      })}
      {description && !invalid && (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {invalid && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {errors.join(t('، ', ','))}
        </p>
      )}
    </div>
  )
}
