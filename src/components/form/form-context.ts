import { createFormHookContexts } from '@tanstack/react-form'

/** Contexts shared by all field/form components registered in `useAppForm`. */
export const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()
