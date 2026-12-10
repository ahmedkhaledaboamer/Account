import type { CasesRepository } from './cases-repository'
import { createMockCasesRepository } from './mock-cases-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const casesRepository: CasesRepository = createMockCasesRepository()

export type { CasesRepository }
