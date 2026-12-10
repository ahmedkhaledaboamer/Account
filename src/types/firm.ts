import type { DocKind } from '@/lib/numbering'
import type { ISODate } from './common'

/** Firm profile & accounting settings (editable in Settings; printed on documents). */
export interface FirmSettings {
  nameAr: string
  nameEn: string
  /** Professional license (Dubai Department of Economy & Tourism). */
  licenseNo: string
  licenseAuthority: string
  licenseAuthorityEn?: string
  licenseExpiry: ISODate
  /** UAE Tax Registration Number (15 digits). */
  trn: string
  addressAr: string
  addressEn?: string
  phone: string
  email: string
  logoUrl: string
  currency: 'AED'
  vat: {
    enabled: boolean
    /** Basis points: 500 = 5%. */
    rateBp: number
    /** Supplies dated before this carry no VAT. */
    effectiveFrom: ISODate
    /** First month of a tax period (3 → Mar–May, Jun–Aug, Sep–Nov, Dec–Feb). */
    periodAnchorMonth: number
    periodMonths: number
  }
  /** 1 = January. */
  fiscalYearStartMonth: number
  numbering: {
    /** Digits of the sequence part: 4 → INV-2026-0001. */
    padding: number
    /** Prefix per document kind (A–Z / digits). Changing one starts a new sequence. */
    prefixes: Record<DocKind, string>
  }
}
