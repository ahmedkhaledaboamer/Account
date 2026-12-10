/**
 * Static brand defaults for the shell (logo, short name). Firm details that
 * appear on documents (TRN, address, license…) live in Settings (mock DB seed)
 * so they are editable and come from the backend later.
 */
import { L } from '@/lib/i18n'

export const BRAND = {
  logoUrl: '/brand/logo.png',
  shortName: L('عادل آل علي', 'Aadel Al Ali'),
  tagline: L('للمحاماة والاستشارات القانونية', 'Advocates & Legal Consultants'),
  /** Sign-in page photo (Dubai skyline, Unsplash License; see README "Credits"). */
  loginImage: {
    url: '/brand/dubai-skyline.webp',
    caption: L('دبي، الإمارات العربية المتحدة', 'Dubai, United Arab Emirates'),
  },
} as const
