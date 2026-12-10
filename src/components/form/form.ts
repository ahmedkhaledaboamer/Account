import { createFormHook } from '@tanstack/react-form'
import {
  ComboboxField,
  DateField,
  MoneyField,
  NumberField,
  SelectField,
  SwitchField,
  CheckboxField,
  TextareaField,
  PasswordField,
  TextField,
} from './fields'
import { Form, ResetButton, SubmitButton } from './form-components'
import { fieldContext, formContext } from './form-context'

/**
 * App-wide form hook. Every feature form uses this so fields look and behave
 * consistently (labels, Arabic errors, a11y wiring).
 *
 *   const form = useAppForm({
 *     defaultValues: { name: '', amount: null as Fils | null },
 *     validators: { onChange: schema },
 *     onSubmit: async ({ value }) => mutation.mutateAsync(schema.parse(value)),
 *   })
 *
 *   <form.AppForm>
 *     <form.Form>
 *       <form.AppField name="name" children={(f) => <f.TextField label="الاسم" required />} />
 *       <form.SubmitButton />
 *     </form.Form>
 *   </form.AppForm>
 */
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    PasswordField,
    TextareaField,
    NumberField,
    MoneyField,
    SelectField,
    DateField,
    ComboboxField,
    SwitchField,
    CheckboxField,
  },
  formComponents: {
    Form,
    SubmitButton,
    ResetButton,
  },
})
