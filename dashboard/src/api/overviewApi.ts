import { apiClient } from './client'
import type { AdminOverviewResponse } from './types'

export const ADMIN_OVERVIEW_QUERY_KEY = ['admin', 'overview'] as const

/** GET /admin/overview: ten live counts (users, posts, unread moderation, pending ID verifications). */
export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  const { data } = await apiClient.get<AdminOverviewResponse>('/admin/overview')
  return data
}
