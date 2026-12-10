import type { Id } from '@/types'
import type { Account, CreateAccountInput, UpdateAccountInput } from '../types'

/**
 * Data contract for the chart of accounts. The UI only knows this interface;
 * swap the implementation in `api/index.ts` to talk to a real backend, e.g.
 *   list:      GET    /api/accounts
 *   create:    POST   /api/accounts
 *   update:    PATCH  /api/accounts/:id
 *   setActive: POST   /api/accounts/:id/activate | /deactivate
 * Validation errors should be returned as `AccountingError`-like payloads
 * ({ issues: [{ code, message }] }) so messages show inline.
 */
export interface AccountsRepository {
  list(): Promise<Account[]>
  create(input: CreateAccountInput): Promise<Account>
  update(id: Id, input: UpdateAccountInput): Promise<Account>
  setActive(id: Id, active: boolean): Promise<Account>
}
