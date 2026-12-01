import { appConfig } from '../../../app/config'
import { providerRequestGuard } from '../providerSession'
import { parsePublicPost } from './feed.types'

// The public Provider detail contract is unconfirmed. Never fall back to Client's private DTO.
export const canReadProviderPost = import.meta.env.DEV && appConfig.useMockApi

export function validPostId(value: string) {
  return Boolean(value.trim()) && value === value.trim() && value !== '.' && value !== '..' &&
    !value.includes('/') && !value.includes('\\') && ![...value].some(character => character.charCodeAt(0) < 32)
}

export async function getPublicPost(accountId: string, postId: string, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  if (!validPostId(postId)) throw new Error('A valid post ID is required.')
  if (!canReadProviderPost) throw new Error('Public post details are currently unavailable.')
  const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
  checkSession()
  const raw = await getProviderDatabase(accountId).getPost(postId, signal)
  signal.throwIfAborted()
  checkSession()
  return parsePublicPost(raw, postId)
}
