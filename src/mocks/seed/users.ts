import type { UserRecord } from '../db'
import { SEED_IDS } from './ids'

/**
 * Demo sign-in, shown on the sign-in page while the app runs on the mock backend.
 * `.test` is a reserved domain, so this address can never belong to anyone.
 */
export const DEMO_CREDENTIALS = { email: 'admin@firm.test', password: 'Admin@2026' } as const

export function buildSeedUsers(): UserRecord[] {
  return [
    {
      id: SEED_IDS.users.admin,
      name: 'مدير النظام',
      nameEn: 'System Administrator',
      email: DEMO_CREDENTIALS.email,
      phone: '',
      jobTitle: '',
      role: 'admin',
      createdAt: '2026-01-01T08:00:00.000Z',
      // hashPassword(DEMO_CREDENTIALS.password, passwordSalt)
      passwordSalt: '9f2c7a1e4b8d4c6aa1d3e5f7b9c0d2e4',
      passwordHash: '5b792028f1a400ba3556cc05b96655c4e8705fac9fb025e069d05e3201da3800',
    },
  ]
}
