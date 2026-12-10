import { AccountingError, issue, type AccountingIssue } from '@/domain/accounting'
import { read, resetDb, simulate, write } from '@/mocks'
import type { FirmSettings } from '../types'
import type { SettingsRepository } from './settings-repository'
import { L } from '@/lib/i18n'

const PREFIX_PATTERN = /^[A-Z][A-Z0-9]{0,5}$/

/** Server-side guard (the form validates too): numbering must stay unambiguous. */
function validate(settings: FirmSettings) {
  const issues: AccountingIssue[] = []
  const prefixes = Object.values(settings.numbering.prefixes)
  if (prefixes.some((p) => !PREFIX_PATTERN.test(p)))
    issues.push(
      issue(
        'INVALID_CODE',
        L(
          'بادئة الترقيم: حروف إنجليزية كبيرة وأرقام (حتى 6)، تبدأ بحرف',
          'Numbering prefix: capital English letters and digits (up to 6), starting with a letter',
        ),
      ),
    )
  if (new Set(prefixes).size !== prefixes.length)
    issues.push(
      issue(
        'DUPLICATE_CODE',
        L(
          'لكل نوع مستند بادئة ترقيم مختلفة',
          'Each document type needs a different numbering prefix',
        ),
      ),
    )
  if (!(settings.numbering.padding >= 3 && settings.numbering.padding <= 6))
    issues.push(
      issue(
        'INVALID_CODE',
        L('عدد خانات الرقم التسلسلي بين 3 و6', 'The sequence must have 3 to 6 digits'),
      ),
    )
  if (!(
    Number.isInteger(settings.vat.rateBp) &&
    settings.vat.rateBp >= 0 &&
    settings.vat.rateBp <= 10_000
  ))
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L('نسبة الضريبة بين 0 و100', 'The VAT rate must be between 0 and 100'),
      ),
    )
  if (issues.length) throw new AccountingError(issues)
}

export function createMockSettingsRepository(): SettingsRepository {
  return {
    get: () => simulate(() => read((db) => db.settings)),
    update: (settings) =>
      simulate(() =>
        write((db) => {
          validate(settings)
          db.settings = settings
          return db.settings
        }),
      ),
    sequences: () => simulate(() => read((db) => db.counters)),
    resetDemo: () => simulate(() => resetDb()),
  }
}
