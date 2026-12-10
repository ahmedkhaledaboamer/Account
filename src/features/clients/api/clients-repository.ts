import type { Id } from '@/types'
import type { Client, ClientInput } from '../types'

/**
 * Data contract for clients (الموكلون). Suggested REST mapping:
 *   list       GET   /api/clients
 *   get        GET   /api/clients/:id
 *   create     POST  /api/clients
 *   update     PUT   /api/clients/:id
 *   setActive  POST  /api/clients/:id/activate | /deactivate
 * The server assigns `code` (CL-0001…). Deactivation must be refused while the
 * client still has trust money held or fees outstanding.
 */
export interface ClientsRepository {
  list(): Promise<Client[]>
  get(id: Id): Promise<Client>
  create(input: ClientInput): Promise<Client>
  update(id: Id, input: ClientInput): Promise<Client>
  setActive(id: Id, active: boolean): Promise<Client>
}
