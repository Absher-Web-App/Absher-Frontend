import { createMockDatabase } from './database'

// Acts as the demo server, independently of the signed-in role's query cache.
// Memory only: never persist addresses, contacts, credentials or notes to storage.
let database = createMockDatabase('mock-client')
let revision = 0
export function getDemoMarketplace() { return database }
export function getDemoRevision() { return revision }
export function resetDemoMarketplace() {
  database.dispose()
  database = createMockDatabase('mock-client')
  revision++
}
if (import.meta.hot) import.meta.hot.dispose(() => database.dispose())
