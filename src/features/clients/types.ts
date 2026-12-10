import type { Client, ClientKind } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type { Client, ClientKind }

export interface ClientInput {
  kind: ClientKind
  name: string
  nameEn?: string
  idNumber?: string
  trn?: string
  phone?: string
  email?: string
  address?: string
  notes?: string
}

export const CLIENT_KIND_LABELS: Record<ClientKind, LocalizedText> = {
  individual: L('فرد', 'Individual'),
  company: L('شركة / مؤسسة', 'Company / establishment'),
}

export const CLIENT_PROFILE_TABS = ['cases', 'statement', 'trust', 'documents'] as const
export type ClientProfileTab = (typeof CLIENT_PROFILE_TABS)[number]
