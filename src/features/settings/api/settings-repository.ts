import type { FirmSettings } from '../types'

/**
 * Firm profile & accounting settings.
 *   get         GET  /api/settings
 *   update      PUT  /api/settings
 *   sequences   GET  /api/settings/sequences   → last number used per "PREFIX-YEAR"
 *   resetDemo   (mock only — a real backend has no demo data to restore)
 */
export interface SettingsRepository {
  get(): Promise<FirmSettings>
  update(settings: FirmSettings): Promise<FirmSettings>
  sequences(): Promise<Record<string, number>>
  resetDemo(): Promise<void>
}
