import { appConfig } from '../../../app/config'
import { authenticatedRequest } from '../../auth/session'
import { providerRequestGuard } from '../providerSession'
import { parseProviderProfile } from './profile.types'
import { profileUpdateSchema, type ProfileUpdate } from './profile.schema'

/** Replace the live branch only after the backend confirms own-profile identity. */
export function resolveOwnProfileId(accountId: string): string | null {
  if (!accountId) return null
  if (import.meta.env.DEV && appConfig.useMockApi) return `mock-profile-${accountId}`
  return null
}

export async function getProviderProfile(accountId: string, profileId: string, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  if (!profileId.trim() || profileId === '.' || profileId === '..') throw new Error('A provider profile ID is required.')
  let response: unknown
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    response = await getProviderDatabase(accountId).getProfile(signal)
  } else {
    response = await authenticatedRequest<unknown>(`/providers/${encodeURIComponent(profileId)}`, { signal })
  }
  signal.throwIfAborted()
  checkSession()
  return parseProviderProfile(response, profileId)
}

export async function updateProviderProfile(accountId: string, input: ProfileUpdate): Promise<void> {
  const checkSession = providerRequestGuard(accountId)
  const payload = profileUpdateSchema.parse(input)
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    await getProviderDatabase(accountId).updateProfile(payload)
  } else {
    await authenticatedRequest('/providers/me', { method: 'PATCH', json: payload, response: 'empty' })
  }
  checkSession()
}
