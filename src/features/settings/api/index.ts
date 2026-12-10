import type { SettingsRepository } from './settings-repository'
import { createMockSettingsRepository } from './mock-settings-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const settingsRepository: SettingsRepository = createMockSettingsRepository()

export type { SettingsRepository }
