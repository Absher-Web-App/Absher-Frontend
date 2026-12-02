import { z } from 'zod'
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

  const { categoryId, description, city, area, latitude, longitude, max_price, timing_type, expires_at, scheduled_at, exact_address } = post
  const result = await authenticatedRequest<{ id?: unknown } | null>('/posts', {
    method: 'POST',
    json: {
      categoryId, description, city, area,
      maxPrice: max_price,
      timingType: timing_type,
      ...(expires_at && { expiresAt: expires_at }),
      ...(scheduled_at && { scheduledAt: scheduled_at }),
      ...(exact_address !== null && { exactAddress: exact_address }),
      ...(latitude !== null && longitude !== null && { latitude, longitude }),
    },
  })
  if (typeof result?.id !== 'string' || !result.id.trim()) {
    throw new ApiError('The gateway did not return a post ID.', { kind: 'invalid-response' })
  }
  return { id: result.id }
}

const postListLimit = 20
const postListPage = z.object({ data: z.array(z.unknown()).max(postListLimit), nextCursor: z.string().min(1).nullable() })

export async function getMyPosts(clientId: string, signal: AbortSignal, cursor: string | null = null) {
  if (clientId !== currentClientId()) throw unavailablePost()
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { listMockPosts } = await import('../../../mocks/posts')
    signal.throwIfAborted()
    return { items: parseOwnedPostList(listMockPosts(clientId), clientId), nextCursor: null }
  }
  const query = new URLSearchParams({ limit: String(postListLimit) })
  if (cursor) query.set('cursor', cursor)
  const result = postListPage.safeParse(await authenticatedRequest<unknown>(`/posts/mine?${query}`, { signal }))
  if (!result.success || (cursor !== null && result.data.nextCursor === cursor)) {
    throw new ApiError('The gateway returned an invalid post list.', { kind: 'invalid-response' })
  }
  if (clientId !== currentClientId()) throw unavailablePost()
  return { items: parseOwnedPostList(result.data.data, clientId), nextCursor: result.data.nextCursor }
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

export async function cancelOpenPost(clientId: string, postId: string) {
  if (clientId !== currentClientId()) throw unavailablePost()
  if (import.meta.env.DEV && appConfig.useMockApi) {
    const { cancelMockPost } = await import('../../../mocks/posts')
    cancelMockPost(clientId, postId)
    return
  }
  await authenticatedRequest(`/posts/${encodeURIComponent(postId)}/cancel`, { method: 'POST', response: 'empty' })
}
