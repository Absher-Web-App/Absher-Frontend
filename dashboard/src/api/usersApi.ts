import { apiClient } from './client'
import type {
  ListAdminUsersData,
  PaginatedAdminUsersResponse,
  SuspendUserRequest,
  UserResponse,
} from './types'
import { realOrMock } from './fallback'
import { mockListUsers, mockSetUserSuspension } from './mocks/dashboardMockStore'

export const ADMIN_USERS_QUERY_KEY = ['admin', 'users'] as const

/** Query parameters accepted by GET /admin/users (taken from the generated contract). */
export type AdminUsersQuery = NonNullable<ListAdminUsersData['query']>

/** GET /admin/users: offset pagination `{ data, total, page, limit }`. */
export async function listAdminUsers(query: AdminUsersQuery): Promise<PaginatedAdminUsersResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.get<PaginatedAdminUsersResponse>('/admin/users', { params: query, timeout: 8000 })
      return data
    },
    () => mockListUsers(query),
    { fallbackOn404: true },
  )
}

/** PATCH /admin/users/{id}/suspend. `{ isSuspended: false }` unsuspends. 403 if targeting yourself. */
export async function setUserSuspension(id: string, body: SuspendUserRequest): Promise<UserResponse> {
  return realOrMock(
    async () => {
      const { data } = await apiClient.patch<UserResponse>(`/admin/users/${encodeURIComponent(id)}/suspend`, body, { timeout: 8000 })
      return data
    },
    () => mockSetUserSuspension(id, body),
  )
}
