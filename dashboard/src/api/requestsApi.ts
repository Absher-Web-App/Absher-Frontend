import { apiClient } from './client'
import type { ListAdminPostsData, PaginatedAdminPostsResponse, PostResponse } from './types'

export const ADMIN_POSTS_QUERY_KEY = ['admin', 'posts'] as const
export const POST_DETAIL_QUERY_KEY = ['admin', 'post-detail'] as const

/** Query parameters accepted by GET /admin/posts (taken from the generated contract). */
export type AdminPostsQuery = NonNullable<ListAdminPostsData['query']>

/** GET /admin/posts: offset pagination `{ data, total, page, limit }`, newest first. */
export async function listAdminPosts(query: AdminPostsQuery): Promise<PaginatedAdminPostsResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockListPosts(query)
  const { data } = await apiClient.get<PaginatedAdminPostsResponse>('/admin/posts', { params: query, timeout: 8000 })
  return data
}

/** GET /posts/{id}: full post details (also used by the admin to inspect a request). */
export async function getPostById(id: string): Promise<PostResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockGetPostById(id)
  const { data } = await apiClient.get<PostResponse>(
    `/posts/${encodeURIComponent(id)}`,
    { timeout: 8000 },
  )
  return data
}