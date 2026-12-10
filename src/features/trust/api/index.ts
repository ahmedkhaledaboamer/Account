import type { TrustRepository } from './trust-repository'
import { createMockTrustRepository } from './mock-trust-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const trustRepository: TrustRepository = createMockTrustRepository()

export type { TrustRepository }
