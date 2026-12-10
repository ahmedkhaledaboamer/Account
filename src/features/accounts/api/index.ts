import type { AccountsRepository } from './accounts-repository'
import { createMockAccountsRepository } from './mock-accounts-repository'

/** Swap point: replace with `createHttpAccountsRepository(apiClient)` when the backend exists. */
export const accountsRepository: AccountsRepository = createMockAccountsRepository()

export type { AccountsRepository }
