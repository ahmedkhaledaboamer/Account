import { type Translatable } from '@/lib/i18n-text'
/**
 * Calendar date without time, ISO-8601 `yyyy-MM-dd` (e.g. "2026-01-31").
 * Accounting documents are dated by day, so we avoid timezone drift by never
 * storing them as Date/timestamps.
 */
export type ISODate = string

/** Full ISO-8601 timestamp, e.g. "2026-01-31T10:15:00.000Z" (audit fields). */
export type ISODateTime = string

/** Opaque entity id. Today a UUID from the mock layer; tomorrow the server's id. */
export type Id = string

export interface AuditFields {
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

/** Generic select option used by form fields and table filters. */
export interface Option<TValue extends string = string> {
  value: TValue
  label: Translatable
  description?: string
  disabled?: boolean
}
