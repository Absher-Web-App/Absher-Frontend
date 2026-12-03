import { appConfig } from '../../../app/config'
import { authenticatedRequest } from '../../auth/session'
import { providerRequestGuard } from '../providerSession'
import { parseMockOwnProviderProfile, parseOwnProviderProfile, type OwnProviderProfile } from './profile.types'
import { profileUpdateSchema, verificationFileSchema, type ProfileUpdate } from './profile.schema'

export function resolveOwnProfileId(accountId: string): string | null {
  if (!accountId) return null
  if (import.meta.env.DEV && appConfig.useMockApi) return `mock-profile-${accountId}`
  return accountId
}

export async function getProviderProfile(accountId: string, profileId: string, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  if (!profileId.trim() || profileId === '.' || profileId === '..') throw new Error('A provider profile ID is required.')
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    const response = await getProviderDatabase(accountId).getProfile(signal)
    signal.throwIfAborted()
    checkSession()
    return parseMockOwnProviderProfile(response, profileId)
  }
  const response = await authenticatedRequest<unknown>('/providers/me', { signal })
  checkSession()
  return parseOwnProviderProfile(response, accountId)
}

export async function submitProviderVerification(accountId: string, file: File, signal?: AbortSignal): Promise<OwnProviderProfile> {
  const checkSession = providerRequestGuard(accountId)
  const image = verificationFileSchema.parse(file)
  signal?.throwIfAborted()
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    const profile = await getProviderDatabase(accountId).submitVerification(signal)
    signal?.throwIfAborted()
    checkSession()
    return parseMockOwnProviderProfile(profile, `mock-profile-${accountId}`)
  }
  const form = new FormData()
  form.append('file', image)
  const response = await authenticatedRequest<unknown>('/providers/me/verification', { method: 'POST', form, signal })
  checkSession()
  return parseOwnProviderProfile(response, accountId)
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
