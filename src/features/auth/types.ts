import { L, type LocalizedText } from '@/lib/i18n'
import type { ISODateTime, User, UserRole } from '@/types'

export type { User, UserRole }

/** The signed-in user and when the sign-in lapses. */
export interface Session {
  user: User
  expiresAt: ISODateTime
}

export interface SignInInput {
  email: string
  password: string
  /** Keep the session after the browser closes (30 days instead of the tab's life). */
  remember: boolean
}

export interface ProfileInput {
  name: string
  nameEn?: string
  email: string
  phone?: string
  jobTitle?: string
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

export const ROLE_LABELS: Record<UserRole, LocalizedText> = {
  admin: L('مدير النظام', 'Administrator'),
  accountant: L('محاسب', 'Accountant'),
  partner: L('شريك', 'Partner'),
  viewer: L('اطلاع فقط', 'View only'),
}
