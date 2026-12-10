/**
 * Runtime i18n. The UI language lives in the preferences store; switching it
 * re-mounts the app tree (see LanguageBoundary), so `t()` can simply read the
 * current language whenever it is called — in components, callbacks, validators
 * and the mock API alike.
 *
 *   t('الفواتير', 'Invoices')          inline text (render time / runtime)
 *   L('مسودة', 'Draft')                module-level constant, resolve with t(x)
 *   msg('أدخل الاسم', 'Enter a name')  Zod message (evaluated when validating)
 *   displayName(account)               an entity's English name when shown in English
 *
 * Never call t() at module scope: that freezes the language at import time.
 */
import { usePreferences } from './preferences'
import { L, pickName, pickText, type Lang, type LocalizedText } from './i18n-text'

export * from './i18n-text'

/** Current UI language (outside React or inside render). */
export function getLang(): Lang {
  return usePreferences.getState().language
}

/** Current UI language as a React subscription. */
export function useLang(): Lang {
  return usePreferences((s) => s.language)
}

/** Translate: `t('عربي', 'English')`, or resolve a LocalizedText / pass a plain string through. */
export function t(ar: string, en: string): string
export function t(text: LocalizedText | string): string
export function t(text: LocalizedText | string, en?: string): string {
  const lang = getLang()
  if (typeof text === 'string' && en !== undefined) return lang === 'ar' ? text : en
  return pickText(text, lang)
}

/** Zod error message resolved at validation time: `.min(1, msg('مطلوب', 'Required'))`. */
export function msg(ar: string, en: string): { error: () => string } {
  return { error: () => t(ar, en) }
}

/** An entity's display name in the current language (falls back to the Arabic name). */
export function displayName(entity: { name: string; nameEn?: string | null }): string {
  return pickName(entity, getLang())
}

/**
 * The entity's name in the language that is NOT on screen (the Arabic name under an
 * English one and vice versa), for a secondary line. Null when there's no distinct one.
 */
export function otherName(entity: {
  name: string
  nameEn?: string | null
}): { text: string; lang: Lang } | null {
  const en = entity.nameEn?.trim()
  if (!en || en === entity.name.trim()) return null
  return getLang() === 'en' ? { text: entity.name, lang: 'ar' } : { text: en, lang: 'en' }
}

/** Tab-title suffix and other app-wide names. */
export const APP_TITLE: LocalizedText = L(
  'عادل آل علي للمحاماة — النظام المحاسبي',
  'Aadel Al Ali Advocates — Accounting',
)
