import { appConfig } from '../../../app/config'
import { authenticatedRequest, getSession } from '../../auth/session'
import { ApiError } from '../../../shared/api/apiError'
import type { CreatePost } from './createPost.schema'
import { parseOwnedPost, parseOwnedPostList, unavailablePost } from './posts.types'

function currentClientId() {
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.role !== 'client') throw unavailablePost()
  return session.user.id
}

export async function createPost(post: CreatePost): Promise<{ id: string }> {
  const clientId = currentClientId()
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { createMockPost } = await import('../../../mocks/posts')
    return createMockPost(clientId, post)
  }

  const result = await authenticatedRequest<{ id?: unknown } | null>('/posts', { method: 'POST', json: post })
  if (typeof result?.id !== 'string' || !result.id.trim()) {
    throw new ApiError('The gateway did not return a post ID.', { kind: 'invalid-response' })
  }
  return { id: result.id }
}

export async function getMyPosts(clientId: string, signal: AbortSignal) {
  if (clientId !== currentClientId()) throw unavailablePost()
  let result: unknown
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { listMockPosts } = await import('../../../mocks/posts')
    signal.throwIfAborted()
    result = listMockPosts(clientId)
  } else {
    result = await authenticatedRequest<unknown>('/posts/mine', { signal })
  }
  return parseOwnedPostList(result, clientId)
}

export async function getOwnedPost(clientId: string, postId: string, signal: AbortSignal) {
  if (clientId !== currentClientId() || !postId || postId === '.' || postId === '..') throw unavailablePost()
  let result: unknown
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { getMockPost } = await import('../../../mocks/posts')
    signal.throwIfAborted()
    result = getMockPost(clientId, postId)
  } else {
    result = await authenticatedRequest<unknown>(`/posts/${encodeURIComponent(postId)}`, { signal })
  }
  return parseOwnedPost(result, clientId, postId)
}

// Enable gateway cancellation here once its method and path are confirmed.
export const canCancelOpenPost = import.meta.env.DEV && appConfig.useMockApi

export async function cancelOpenPost(clientId: string, postId: string) {
  if (clientId !== currentClientId()) throw unavailablePost()
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { cancelMockPost } = await import('../../../mocks/posts')
    cancelMockPost(clientId, postId)
    return
  }
  throw new Error('Permanent cancellation is unavailable at the gateway.')
}
