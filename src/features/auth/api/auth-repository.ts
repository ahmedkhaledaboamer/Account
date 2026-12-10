import type { ChangePasswordInput, ProfileInput, Session, SignInInput, User } from '../types'

/**
 * Sign-in and the signed-in user's own account.
 * REST mapping: POST /api/auth/login, POST /api/auth/logout, GET /api/auth/session,
 * PATCH /api/me, POST /api/me/password. The backend owns sessions (an httpOnly cookie
 * or a bearer token kept by the HTTP client) and enforces every permission; the route
 * guard in the app only decides which screen to show.
 */
export interface AuthRepository {
  /** Mock backend only: the demo account offered on the sign-in page. */
  readonly demoCredentials?: { readonly email: string; readonly password: string }
  /** The current session, or null when signed out or expired. */
  getSession(): Promise<Session | null>
  /** Throws AuthError('INVALID_CREDENTIALS') for an unknown email or a wrong password. */
  signIn(input: SignInInput): Promise<Session>
  signOut(): Promise<void>
  updateProfile(input: ProfileInput): Promise<User>
  changePassword(input: ChangePasswordInput): Promise<void>
}
