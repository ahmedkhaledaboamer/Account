import type { JournalEntry } from '@/domain/accounting'
import type { Id } from '@/types'
import type {
  Partner,
  PartnerDepositInput,
  PartnerInput,
  PartnersOverview,
  PartnerUpdate,
} from '../types'

/**
 * Partners and their current accounts (جاري الشركاء).
 * Suggested REST mapping:
 *   overview  GET  /api/partners/overview      → balances, FY movements, profit shares
 *   create    POST /api/partners               → also creates the sub-account under 32
 *   update    PUT  /api/partners/:id
 *   deposit   POST /api/partners/:id/deposits  → journal entry Dr bank/cash, Cr partner
 * Drawings are payment vouchers (POST /api/payments, kind partner_drawing).
 */
export interface PartnersRepository {
  overview(): Promise<PartnersOverview>
  create(input: PartnerInput): Promise<Partner>
  update(id: Id, input: PartnerUpdate): Promise<Partner>
  deposit(input: PartnerDepositInput): Promise<JournalEntry>
}
