import type { ISODateTime, Id } from './common'

/** What a signed-in person may do. Enforcement belongs to the backend; the UI only adapts. */
export type UserRole = 'admin' | 'accountant' | 'partner' | 'viewer'

/** A person who signs in to the system (never carries credentials). */
export interface User {
  id: Id
  /** Name in Arabic (canonical). */
  name: string
  nameEn?: string
  email: string
  phone?: string
  jobTitle?: string
  role: UserRole
  createdAt: ISODateTime
  lastLoginAt?: ISODateTime
}
