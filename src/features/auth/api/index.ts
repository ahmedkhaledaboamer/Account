import type { AuthRepository } from './auth-repository'
import { createMockAuthRepository } from './mock-auth-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const authRepository: AuthRepository = createMockAuthRepository()

export type { AuthRepository }
export { AuthError, type AuthErrorCode } from './auth-error'
