import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_CREDENTIALS, resetDb } from '@/mocks'
import { AuthError } from './auth-error'
import { createMockAuthRepository } from './mock-auth-repository'

const auth = createMockAuthRepository()
const failsWith = (code: string) => (e: unknown) => e instanceof AuthError && e.code === code
const signIn = (password: string = DEMO_CREDENTIALS.password) =>
  auth.signIn({ email: DEMO_CREDENTIALS.email, password, remember: true })

describe('mock auth repository', () => {
  beforeEach(async () => {
    resetDb()
    await auth.signOut()
  })

  it('signs in with the demo account and keeps the session', async () => {
    expect(await auth.getSession()).toBeNull()
    const session = await auth.signIn({
      email: '  ADMIN@firm.test ',
      password: DEMO_CREDENTIALS.password,
      remember: false,
    })
    expect(session.user.email).toBe(DEMO_CREDENTIALS.email)
    expect(session.user).not.toHaveProperty('passwordHash')
    expect(session.user.lastLoginAt).toBeDefined()
    expect((await auth.getSession())?.user.id).toBe(session.user.id)
    await auth.signOut()
    expect(await auth.getSession()).toBeNull()
  })

  it('rejects a wrong password or an unknown email with the same error', async () => {
    await expect(signIn('nope')).rejects.toSatisfy(failsWith('INVALID_CREDENTIALS'))
    await expect(
      auth.signIn({ email: 'who@firm.test', password: 'x', remember: false }),
    ).rejects.toSatisfy(failsWith('INVALID_CREDENTIALS'))
  })

  it('changes the password only with the current one and a strong new one', async () => {
    await signIn()
    await expect(
      auth.changePassword({ currentPassword: 'wrong', newPassword: 'NewPass123' }),
    ).rejects.toSatisfy(failsWith('WRONG_PASSWORD'))
    await expect(
      auth.changePassword({ currentPassword: DEMO_CREDENTIALS.password, newPassword: 'short' }),
    ).rejects.toSatisfy(failsWith('WEAK_PASSWORD'))
    await auth.changePassword({
      currentPassword: DEMO_CREDENTIALS.password,
      newPassword: 'NewPass123',
    })
    await auth.signOut()
    await expect(signIn()).rejects.toSatisfy(failsWith('INVALID_CREDENTIALS'))
    expect((await signIn('NewPass123')).user.email).toBe(DEMO_CREDENTIALS.email)
  })

  it('updates the profile and requires a signed-in user', async () => {
    await expect(auth.updateProfile({ name: 'x', email: 'x@firm.test' })).rejects.toSatisfy(
      failsWith('NOT_SIGNED_IN'),
    )
    await signIn()
    const user = await auth.updateProfile({
      name: '',
      nameEn: 'Office Manager',
      email: 'manager@firm.test',
      phone: '+971 50 000 0000',
    })
    expect(user).toMatchObject({ name: 'Office Manager', nameEn: 'Office Manager' })
    expect((await auth.getSession())?.user.email).toBe('manager@firm.test')
    await expect(auth.updateProfile({ name: 'x', email: 'not-an-email' })).rejects.toSatisfy(
      failsWith('INVALID_PROFILE'),
    )
  })
})
