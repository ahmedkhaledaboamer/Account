import { DOC_PREFIXES } from '@/lib/numbering'
import type { FirmSettings } from '@/types'

export type FirmContact = Pick<FirmSettings, 'addressAr' | 'addressEn' | 'phone' | 'email'>

/**
 * Placeholders, so the repository never holds the firm's contact details. Put the real ones
 * in `firm-contact.local.ts` next to this file (git-ignored, `export default { … }`) and the
 * seed uses them instead.
 */
const PLACEHOLDER_CONTACT: FirmContact = {
  addressAr: 'دبي، الإمارات العربية المتحدة',
  addressEn: 'Dubai, United Arab Emirates',
  phone: '+971 4 000 0000',
  email: 'info@example.com',
}

const localContact = Object.values(
  import.meta.glob<FirmContact>('./firm-contact.local.ts', { eager: true, import: 'default' }),
)[0]

/** From the firm's professional license (1610430) and FTA VAT certificate. */
export const seedSettings: FirmSettings = {
  nameAr: 'عادل آل علي للمحاماة والاستشارات القانونية',
  nameEn: 'AADEL AL ALI ADVOCATES & LEGAL CONSULTANTS',
  licenseNo: '1610430',
  licenseAuthority: 'دائرة الاقتصاد والسياحة في دبي',
  licenseAuthorityEn: 'Dubai Department of Economy and Tourism',
  licenseExpiry: '2027-03-02',
  trn: '105536954800003',
  ...PLACEHOLDER_CONTACT,
  ...localContact,
  logoUrl: '/brand/logo.png',
  currency: 'AED',
  vat: {
    enabled: true,
    rateBp: 500,
    effectiveFrom: '2026-09-01',
    periodAnchorMonth: 3,
    periodMonths: 3,
  },
  fiscalYearStartMonth: 1,
  numbering: { padding: 4, prefixes: { ...DOC_PREFIXES } },
}
