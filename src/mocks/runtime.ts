import { getSession, subscribeSession } from '../features/auth/session'
import { unavailablePost } from '../features/client/posts/posts.types'
import { createMockDatabase, type MockDatabase } from './database'
import { getDemoMarketplace } from './demoWorld'

let current: { clientId: string; database: MockDatabase } | undefined
function reset() { current?.database.dispose(); current = undefined }
const unsubscribe = subscribeSession(() => {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'client' || session.user.id !== current?.clientId) reset()
})
if (import.meta.hot) import.meta.hot.dispose(() => { unsubscribe(); reset() })

export function getMockDatabase() {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'client') throw unavailablePost()
  if (session.user.id === 'mock-client') return getDemoMarketplace()
  if (current?.clientId !== session.user.id) {
    reset()
    current = { clientId: session.user.id, database: createMockDatabase(session.user.id) }
  }
  return current.database
}
