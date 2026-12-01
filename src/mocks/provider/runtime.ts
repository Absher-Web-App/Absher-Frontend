import { getSession, subscribeSession } from '../../features/auth/session'
import { assertProviderAccount } from '../../features/provider/providerSession'
import { createProviderDatabase } from './database'

let current: { accountId: string; database: ReturnType<typeof createProviderDatabase> } | undefined
function reset() { current?.database.dispose(); current = undefined }
const unsubscribe = subscribeSession(() => {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'provider' || session.user.id !== current?.accountId) reset()
})
if (import.meta.hot) import.meta.hot.dispose(() => { unsubscribe(); reset() })

export function getProviderDatabase(accountId: string) {
  assertProviderAccount(accountId)
  if (current?.accountId !== accountId) {
    reset()
    current = { accountId, database: createProviderDatabase(`mock-profile-${accountId}`) }
  }
  return current.database
}
