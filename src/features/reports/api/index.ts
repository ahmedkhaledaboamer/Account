import type { ReportsRepository } from './reports-repository'
import { createMockReportsRepository } from './mock-reports-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const reportsRepository: ReportsRepository = createMockReportsRepository()

export type { ReportsRepository }
