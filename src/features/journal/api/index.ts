import type { JournalRepository } from './journal-repository'
import { createMockJournalRepository } from './mock-journal-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const journalRepository: JournalRepository = createMockJournalRepository()

export type { JournalRepository }
