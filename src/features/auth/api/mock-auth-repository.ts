import { DEMO_CREDENTIALS, hashPassword, read, simulate, write, type UserRecord } from '@/mocks'
import { createId } from '@/lib/utils'
import type { ISODateTime, Id } from '@/types'
import type { ChangePasswordInput, ProfileInput, Session, SignInInput, User } from '../types'
import { AuthError } from './auth-error'
import type { AuthRepository } from './auth-repository'

const SESSION_KEY = 'aadel-accounting-session'
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000
const TAB_SESSION_MS = 12 * 60 * 60 * 1000
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What the browser keeps: an opaque token standing in for the server's session id. */
interface StoredSession {
  token: string
  userId: Id
  expiresAt: ISODateTime
}

/** Used when Web Storage is unavailable (unit tests). */
let memorySession: StoredSession | null = null

const persistent = () => (typeof localStorage === 'undefined' ? null : localStorage)
const tabScoped = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage)

function loadStored(): StoredSession | null {
  const stores = [persistent(), tabScoped()].filter((s): s is Storage => s !== null)
  if (stores.length === 0) return memorySession
  for (const store of stores) {
    const raw = store.getItem(SESSION_KEY)
    if (!raw) continue
    try {
      return JSON.parse(raw) as StoredSession
    } catch {
      store.removeItem(SESSION_KEY)
    }
  }
  return null
}

function saveStored(session: StoredSession, remember: boolean) {
  clearStored()
  const store = remember ? persistent() : (tabScoped() ?? persistent())
  if (store) store.setItem(SESSION_KEY, JSON.stringify(session))
  else memorySession = session
}

function clearStored() {
  memorySession = null
  persistent()?.removeItem(SESSION_KEY)
  tabScoped()?.removeItem(SESSION_KEY)
}

/** The public profile (credentials never leave the "server"). */
function toUser({ passwordSalt: _salt, passwordHash: _hash, ...user }: UserRecord): User {
  return user
}

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const isStrong = (password: string) =>
  password.length >= 8 && /\p{L}/u.test(password) && /\p{N}/u.test(password)

/** The signed-in user's id, or AuthError('NOT_SIGNED_IN'). */
function requireUserId(): Id {
  const stored = loadStored()
  if (!stored || stored.expiresAt <= new Date().toISOString()) throw new AuthError('NOT_SIGNED_IN')
  return stored.userId
}

export function createMockAuthRepository(): AuthRepository {
  return {
    demoCredentials: DEMO_CREDENTIALS,

    getSession: () =>
      simulate(() => {
        const stored = loadStored()
        if (!stored) return null
        const user = read((db) => db.users.find((u) => u.id === stored.userId))
        if (!user || stored.expiresAt <= new Date().toISOString()) {
          clearStored()
          return null
        }
        return { user: toUser(user), expiresAt: stored.expiresAt } satisfies Session
      }),

    signIn: ({ email, password, remember }: SignInInput) =>
      simulate(() => {
        const record = read((db) => db.users.find((u) => sameEmail(u.email, email)))
        if (!record || hashPassword(password, record.passwordSalt) !== record.passwordHash)
          throw new AuthError('INVALID_CREDENTIALS')
        const now = new Date()
        const user = write((db) => {
          const draft = db.users.find((u) => u.id === record.id)
          if (!draft) throw new AuthError('INVALID_CREDENTIALS')
          draft.lastLoginAt = now.toISOString()
          return draft
        })
        const expiresAt = new Date(
          now.getTime() + (remember ? REMEMBER_MS : TAB_SESSION_MS),
        ).toISOString()
        saveStored({ token: createId('ses'), userId: user.id, expiresAt }, remember)
        return { user: toUser(user), expiresAt } satisfies Session
      }),

    signOut: () => simulate(() => clearStored()),

    updateProfile: (input: ProfileInput) =>
      simulate(() => {
        const userId = requireUserId()
        const name = input.name.trim() || input.nameEn?.trim() || ''
        const email = input.email.trim()
        if (!name || !EMAIL.test(email)) throw new AuthError('INVALID_PROFILE')
        return toUser(
          write((db) => {
            if (db.users.some((u) => u.id !== userId && sameEmail(u.email, email)))
              throw new AuthError('EMAIL_TAKEN')
            const draft = db.users.find((u) => u.id === userId)
            if (!draft) throw new AuthError('NOT_SIGNED_IN')
            draft.name = name
            draft.nameEn = input.nameEn?.trim() ?? ''
            draft.email = email
            draft.phone = input.phone?.trim() ?? ''
            draft.jobTitle = input.jobTitle?.trim() ?? ''
            return draft
          }),
        )
      }),

    changePassword: ({ currentPassword, newPassword }: ChangePasswordInput) =>
      simulate(() => {
        const userId = requireUserId()
        write((db) => {
          const draft = db.users.find((u) => u.id === userId)
          if (!draft) throw new AuthError('NOT_SIGNED_IN')
          if (hashPassword(currentPassword, draft.passwordSalt) !== draft.passwordHash)
            throw new AuthError('WRONG_PASSWORD')
          if (!isStrong(newPassword)) throw new AuthError('WEAK_PASSWORD')
          draft.passwordSalt = createId().replace(/-/g, '')
          draft.passwordHash = hashPassword(newPassword, draft.passwordSalt)
        })
      }),
  }
}
