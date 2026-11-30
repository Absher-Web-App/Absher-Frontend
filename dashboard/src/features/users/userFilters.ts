import type { AdminUsersQuery } from '../../api/usersApi'

export type RoleFilter = 'all' | 'client' | 'provider'
export type StatusFilter = 'all' | 'active' | 'suspended'

export interface UserFilters {
  role: RoleFilter
  status: StatusFilter
  search: string
  page: number
  limit: number
}

/** Page sizes allowed by the API (limit 1..50). */
export const LIMIT_OPTIONS = [10, 20, 50] as const
export const DEFAULT_LIMIT = 20
/** The API accepts at most 100 characters for `search`. */
export const SEARCH_MAX_LENGTH = 100

export const DEFAULT_FILTERS: UserFilters = {
  role: 'all',
  status: 'all',
  search: '',
  page: 1,
  limit: DEFAULT_LIMIT,
}

function toPositiveInt(value: string | null): number | null {
  if (value === null) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null
}

/** Reads filters from the URL, e.g. /admin/users?role=provider&isSuspended=true (Overview link). */
export function parseFilters(params: URLSearchParams): UserFilters {
  const role = params.get('role')
  const suspended = params.get('isSuspended')
  const limit = toPositiveInt(params.get('limit'))
  return {
    role: role === 'client' || role === 'provider' ? role : 'all',
    status: suspended === 'true' ? 'suspended' : suspended === 'false' ? 'active' : 'all',
    search: (params.get('search') ?? '').slice(0, SEARCH_MAX_LENGTH),
    page: toPositiveInt(params.get('page')) ?? 1,
    limit: LIMIT_OPTIONS.some((option) => option === limit) && limit !== null ? limit : DEFAULT_LIMIT,
  }
}

/** Writes filters to the URL, omitting defaults to keep links short. */
export function toSearchParams(filters: UserFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.role !== 'all') params.set('role', filters.role)
  if (filters.status !== 'all') params.set('isSuspended', filters.status === 'suspended' ? 'true' : 'false')
  if (filters.search) params.set('search', filters.search)
  if (filters.page > 1) params.set('page', String(filters.page))
  if (filters.limit !== DEFAULT_LIMIT) params.set('limit', String(filters.limit))
  return params
}

export function toQuery(filters: UserFilters): AdminUsersQuery {
  const query: AdminUsersQuery = { page: filters.page, limit: filters.limit }
  if (filters.role !== 'all') query.role = filters.role
  if (filters.status !== 'all') query.isSuspended = filters.status === 'suspended'
  if (filters.search) query.search = filters.search
  return query
}

export function hasActiveFilters(filters: UserFilters): boolean {
  return filters.role !== 'all' || filters.status !== 'all' || filters.search !== ''
}
