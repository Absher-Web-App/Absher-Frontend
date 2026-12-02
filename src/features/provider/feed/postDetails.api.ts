import { appConfig } from '../../../app/config'
import { authenticatedRequest } from '../../auth/session'
import { providerRequestGuard } from '../providerSession'
import { parsePublicPost } from './feed.types'

export function validPostId(value: string) {
  return Boolean(value.trim()) && value === value.trim() && value !== '.' && value !== '..' &&
    !value.includes('/') && !value.includes('\\') && ![...value].some(character => character.charCodeAt(0) < 32)
}

export async function getPublicPost(accountId: string, postId: string, signal: AbortSignal) {
  const checkSession = providerRequestGuard(accountId)
  if (!validPostId(postId)) throw new Error('A valid post ID is required.')
  let raw: unknown
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getProviderDatabase } = await import('../../../mocks/provider/runtime')
    checkSession()
    raw = await getProviderDatabase(accountId).getPost(postId, signal)
  } else {
    raw = await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(postId)}`, { signal })
  }
  signal.throwIfAborted()
  checkSession()
  return parsePublicPost(raw, postId)
}
