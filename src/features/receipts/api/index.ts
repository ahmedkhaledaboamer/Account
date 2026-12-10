import type { ReceiptsRepository } from './receipts-repository'
import { createMockReceiptsRepository } from './mock-receipts-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const receiptsRepository: ReceiptsRepository = createMockReceiptsRepository()

export type { ReceiptsRepository }
