import { apiClient } from './client'
import type {
  ListModerationItemsData,
  ModerationItemResponse,
  PaginatedModerationResponse,
  UpdateModerationStatusRequest,
} from './types'

export const ADMIN_MODERATION_QUERY_KEY = ['admin', 'moderation'] as const

/** Query parameters accepted by GET /admin/moderation (taken from the generated contract). */
export type AdminModerationQuery = NonNullable<ListModerationItemsData['query']>

/** The two record kinds the API returns. */
export type ModerationType = ModerationItemResponse['type']

/** GET /admin/moderation: offset pagination `{ data, total, page, limit }`. */
export async function listModerationItems(query: AdminModerationQuery): Promise<PaginatedModerationResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockListModeration(query)
  const { data } = await apiClient.get<PaginatedModerationResponse>('/admin/moderation', { params: query, timeout: 8000 })
  return data
}

/** PATCH /admin/moderation/{type}/{id}. Never send `unread`; the API only accepts reviewed | action_taken. */
export async function updateModerationStatus(
  type: ModerationType,
  id: string,
  body: UpdateModerationStatusRequest,
): Promise<ModerationItemResponse> {
  if (__DASHBOARD_DEMO__) return (await import('./mocks/dashboardMockStore')).mockUpdateModeration(type, id, body)
  const { data } = await apiClient.patch<ModerationItemResponse>(
    `/admin/moderation/${type}/${encodeURIComponent(id)}`,
    body,
    { timeout: 8000 },
  )
  return data
}
