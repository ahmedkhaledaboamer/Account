/**
 * Bilingual text primitives (Arabic + English). Pure data and functions with no
 * app state, so the domain layer can use them too. UI code imports from
 * `@/lib/i18n`, which re-exports everything here plus the runtime helpers.
 */

export type Lang = 'ar' | 'en'

export const LANGS: readonly Lang[] = ['ar', 'en']

/** A piece of UI text in both languages. */
export interface LocalizedText {
  readonly ar: string
  readonly en: string
}

/** UI text that may still need resolving: a plain string passes through `t()` unchanged. */
export type Translatable = string | LocalizedText

/** Bilingual literal for module-level constants: `L('الفواتير', 'Invoices')`. */
export function L(ar: string, en: string): LocalizedText {
  return { ar, en }
}

export function isLocalizedText(value: unknown): value is LocalizedText {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as LocalizedText).ar === 'string' &&
    typeof (value as LocalizedText).en === 'string'
  )
}

/** Pick one language. Plain strings (user data) pass through unchanged. */
export function pickText(text: LocalizedText | string, lang: Lang): string {
  return typeof text === 'string' ? text : text[lang]
}

/** Reading direction of a language. */
export function dirOf(lang: Lang): 'rtl' | 'ltr' {
  return lang === 'ar' ? 'rtl' : 'ltr'
}

/**
 * A counted noun in both languages. Arabic needs four forms (العدد والمعدود):
 * 1 → "فاتورة واحدة", 2 → "فاتورتان", 3–10 → "٣ فواتير", 0/11+ → "١١ فاتورة".
 */
export interface PluralForms {
  ar: { one: string; two: string; few: string; many: string }
  en: { one: string; other: string }
}

export function plural(ar: PluralForms['ar'], en: PluralForms['en']): PluralForms {
  return { ar, en }
}

/** Display name of a record that may carry an English name (accounts, clients). */
export function pickName(entity: { name: string; nameEn?: string | null }, lang: Lang): string {
  return lang === 'en' && entity.nameEn ? entity.nameEn : entity.name
}
