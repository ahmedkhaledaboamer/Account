import { isLocalizedText, t } from './i18n'

/** Human-readable message from any thrown value, in the current UI language. */
export function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'localized' in error &&
    isLocalizedText(error.localized)
  )
    return t(error.localized)
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return t('حدث خطأ غير متوقع', 'Something went wrong')
}

/** Normalize TanStack Form / API errors (strings, issues, bilingual messages) to unique messages. */
export function toErrorMessages(errors: readonly unknown[]): string[] {
  const messages = errors
    .map((e) => {
      if (!e) return null
      if (typeof e === 'string') return e
      if (isLocalizedText(e)) return t(e)
      if (typeof e === 'object' && 'message' in e) {
        if (typeof e.message === 'string') return e.message
        if (isLocalizedText(e.message)) return t(e.message)
      }
      return null
    })
    .filter((m): m is string => !!m)
  return Array.from(new Set(messages))
}

/**
 * Validation messages carried by an error (domain `AccountingError` or an API
 * error payload shaped `{ issues: [{ message }] }`). Falls back to the message.
 */
export function getErrorIssues(error: unknown): string[] {
  if (error && typeof error === 'object' && 'issues' in error && Array.isArray(error.issues)) {
    const messages = toErrorMessages(error.issues as unknown[])
    if (messages.length) return messages
  }
  return [getErrorMessage(error)]
}
