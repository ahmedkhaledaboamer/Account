import * as React from 'react'
import { Loader2Icon } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useFormContext } from './form-context'
import { t } from '@/lib/i18n'

/**
 * <form> wrapper bound to the form context:
 * - prevents native submit, calls form.handleSubmit()
 * - Ctrl/⌘+Enter submits from anywhere (including textareas)
 * - on invalid submit, focuses the first invalid control
 */
interface FormProps extends Omit<React.ComponentProps<'form'>, 'onSubmit'> {
  /**
   * Stop plain Enter in a text input from submitting (for consequential forms,
   * e.g. posting a journal entry). Ctrl/⌘+Enter still submits.
   */
  preventEnterSubmit?: boolean
}

export function Form({ className, children, preventEnterSubmit = false, ...props }: FormProps) {
  const form = useFormContext()
  const ref = React.useRef<HTMLFormElement>(null)

  const submit = async () => {
    await form.handleSubmit()
    if (!form.state.isValid) {
      requestAnimationFrame(() => {
        ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
    }
  }

  return (
    <form
      ref={ref}
      noValidate
      className={cn('space-y-6', className)}
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void submit()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault()
          void submit()
        } else if (
          preventEnterSubmit &&
          e.key === 'Enter' &&
          e.target instanceof HTMLInputElement
        ) {
          e.preventDefault()
        }
      }}
      {...props}
    >
      {children}
    </form>
  )
}

interface SubmitButtonProps extends Omit<ButtonProps, 'type'> {
  pendingLabel?: React.ReactNode
}

/** Disabled while submitting or when the form can't submit; shows a spinner. */
export function SubmitButton({
  children = t('حفظ', 'Save'),
  pendingLabel = t('جارٍ الحفظ…', 'Saving…'),
  disabled,
  ...props
}: SubmitButtonProps) {
  const form = useFormContext()
  return (
    // Stays enabled while the form is invalid: clicking it reveals every error and
    // focuses the first invalid field, instead of a silent disabled button.
    <form.Subscribe selector={(s) => s.isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" disabled={disabled || isSubmitting} {...props}>
          {isSubmitting && <Loader2Icon className="animate-spin" />}
          {isSubmitting ? pendingLabel : children}
        </Button>
      )}
    </form.Subscribe>
  )
}

/** Resets to default values. */
export function ResetButton({
  children = t('إعادة تعيين', 'Reset'),
  ...props
}: Omit<ButtonProps, 'type' | 'onClick'>) {
  const form = useFormContext()
  return (
    <Button type="button" variant="outline" onClick={() => form.reset()} {...props}>
      {children}
    </Button>
  )
}
