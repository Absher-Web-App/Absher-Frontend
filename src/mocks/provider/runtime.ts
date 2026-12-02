import { getSession, subscribeSession } from '../../features/auth/session'
import { assertProviderAccount } from '../../features/provider/providerSession'
import { createLinkedProviderDatabase } from './linkedDatabase'
import { getDemoMarketplace, getDemoRevision } from '../demoWorld'

let current: { accountId: string; revision: number; database: ReturnType<typeof createLinkedProviderDatabase> } | undefined
function reset() { current?.database.dispose(); current = undefined }
const unsubscribe = subscribeSession(() => {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'provider' || session.user.id !== current?.accountId) reset()
})
if (import.meta.hot) import.meta.hot.dispose(() => { unsubscribe(); reset() })

export function getProviderDatabase(accountId: string) {
  assertProviderAccount(accountId)
  if (current?.accountId !== accountId || current.revision !== getDemoRevision()) {
    reset()
    current = { accountId, revision: getDemoRevision(), database: createLinkedProviderDatabase(`mock-profile-${accountId}`, getDemoMarketplace()) }
  }
  return current.database
}
