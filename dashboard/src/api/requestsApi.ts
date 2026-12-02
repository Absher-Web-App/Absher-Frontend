import { apiClient } from './client'
import type { ListAdminPostsData, PaginatedAdminPostsResponse, PostResponse } from './types'
import { realOrMock } from './fallback'
import { mockGetPostById, mockListPosts } from './mocks/dashboardMockStore'

export const ADMIN_POSTS_QUERY_KEY = ['admin', 'posts'] as const
export const POST_DETAIL_QUERY_KEY = ['admin', 'post-detail'] as const

/** Query parameters accepted by GET /admin/posts (taken from the generated contract). */
export type AdminPostsQuery = NonNullable<ListAdminPostsData['query']>

/** GET /admin/posts: offset pagination `{ data, total, page, limit }`, newest first. */
export async function listAdminPosts(query: AdminPostsQuery): Promise<PaginatedAdminPostsResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<PaginatedAdminPostsResponse>('/admin/posts', { params: query, timeout: 8000 })
      return data
    },
    () => mockListPosts(query),
    { fallbackOn404: true },
  )
}

/** GET /posts/{id}: full post details (also used by the admin to inspect a request). */
export async function getPostById(id: string): Promise<PostResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<PostResponse>(
        `/posts/${encodeURIComponent(id)}`,
        { timeout: 8000 },
      )
      return data
    },
    () => mockGetPostById(id),
    { fallbackOn404: true },
  )
}