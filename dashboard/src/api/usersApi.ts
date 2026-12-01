import { apiClient } from './client'
import type {
  ListAdminUsersData,
  PaginatedAdminUsersResponse,
  SuspendUserRequest,
  UserResponse,
} from './types'

export const ADMIN_USERS_QUERY_KEY = ['admin', 'users'] as const

/** Query parameters accepted by GET /admin/users (taken from the generated contract). */
export type AdminUsersQuery = NonNullable<ListAdminUsersData['query']>

/** GET /admin/users: offset pagination `{ data, total, page, limit }`. */
export async function listAdminUsers(query: AdminUsersQuery): Promise<PaginatedAdminUsersResponse> {
  const { data } = await apiClient.get<PaginatedAdminUsersResponse>('/admin/users', { params: query })
  return data
}

/** PATCH /admin/users/{id}/suspend. `{ isSuspended: false }` unsuspends. 403 if targeting yourself. */
export async function setUserSuspension(id: string, body: SuspendUserRequest): Promise<UserResponse> {
  const { data } = await apiClient.patch<UserResponse>(`/admin/users/${encodeURIComponent(id)}/suspend`, body)
  return data
}
