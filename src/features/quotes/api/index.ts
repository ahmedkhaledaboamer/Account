import type { QuotesRepository } from './quotes-repository'
import { createMockQuotesRepository } from './mock-quotes-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const quotesRepository: QuotesRepository = createMockQuotesRepository()

export type { QuotesRepository }
