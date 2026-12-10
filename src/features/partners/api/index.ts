import type { PartnersRepository } from './partners-repository'
import { createMockPartnersRepository } from './mock-partners-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const partnersRepository: PartnersRepository = createMockPartnersRepository()

export type { PartnersRepository }
