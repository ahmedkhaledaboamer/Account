import type { PaymentsRepository } from './payments-repository'
import { createMockPaymentsRepository } from './mock-payments-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const paymentsRepository: PaymentsRepository = createMockPaymentsRepository()

export type { PaymentsRepository }
