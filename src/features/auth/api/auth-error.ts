import { L, type LocalizedText } from '@/lib/i18n'

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'WRONG_PASSWORD'
  | 'WEAK_PASSWORD'
  | 'EMAIL_TAKEN'
  | 'INVALID_PROFILE'
  | 'NOT_SIGNED_IN'

const MESSAGES: Record<AuthErrorCode, LocalizedText> = {
  INVALID_CREDENTIALS: L(
    'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'The email or password is incorrect.',
  ),
  WRONG_PASSWORD: L('كلمة المرور الحالية غير صحيحة.', 'The current password is incorrect.'),
  WEAK_PASSWORD: L(
    'كلمة المرور الجديدة 8 أحرف على الأقل وتحتوي حروفًا وأرقامًا.',
    'The new password needs at least 8 characters, with letters and numbers.',
  ),
  EMAIL_TAKEN: L(
    'هذا البريد الإلكتروني مستخدم لحساب آخر.',
    'This email is already used by another account.',
  ),
  INVALID_PROFILE: L(
    'أدخل الاسم وبريدًا إلكترونيًا صحيحًا.',
    'Enter a name and a valid email address.',
  ),
  NOT_SIGNED_IN: L('انتهت الجلسة. سجّل الدخول مرة أخرى.', 'Your session ended. Sign in again.'),
}

/** Sign-in / account error with a bilingual message (shown as is in forms). */
export class AuthError extends Error {
  readonly code: AuthErrorCode
  readonly localized: LocalizedText
  constructor(code: AuthErrorCode) {
    super(MESSAGES[code].en)
    this.name = 'AuthError'
    this.code = code
    this.localized = MESSAGES[code]
  }
}
