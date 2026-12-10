import type { Id } from '@/types'
import type { Case, CaseInput } from '../types'

/**
 * Data contract for cases / matters (القضايا). Suggested REST mapping:
 *   list    GET  /api/cases?clientId=
 *   get     GET  /api/cases/:id
 *   create  POST /api/cases          → server assigns fileNo (CS-2026-0001)
 *   update  PUT  /api/cases/:id      (client cannot change once money is booked)
 */
export interface CasesRepository {
  list(filter?: { clientId?: Id }): Promise<Case[]>
  get(id: Id): Promise<Case>
  create(input: CaseInput): Promise<Case>
  update(id: Id, input: CaseInput): Promise<Case>
}
