import { createMockDatabase } from './database.ts'
import type { PaymentHistoryEntry } from '../features/client/payments/payments.types.ts'
export { mockOfferPostIds } from './scenarios.ts'

/** Isolated fixture factory for tests; the application uses mocks/runtime.ts. */
export function createMockOfferScenario(initialPayments: readonly PaymentHistoryEntry[] = []) {
  const database = createMockDatabase('mock-client', initialPayments)
  database.loadScenarios()
  return database
}
