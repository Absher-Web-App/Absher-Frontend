import type { AdminPostsQuery } from '../../api/requestsApi'
import type { PostStatus } from '../../api/types'

export type StatusFilter = 'all' | PostStatus

export interface RequestFilters {
  status: StatusFilter
  city: string
  categoryId: string
  page: number
  limit: number
}

/** Page sizes allowed by the API (limit 1..50). */
export const LIMIT_OPTIONS = [10, 20, 50] as const
export const DEFAULT_LIMIT = 20
/** The API accepts at most 60 characters for `city`. */
export const CITY_MAX_LENGTH = 60

export const POST_STATUSES: readonly PostStatus[] = [
  'open',
  'assigned',
  'on_the_way',
  'in_progress',
  'completed',
  'cancelled',
]

export const DEFAULT_FILTERS: RequestFilters = {
  status: 'all',
  city: '',
  categoryId: '',
  page: 1,
  limit: DEFAULT_LIMIT,
}

function toPositiveInt(value: string | null): number | null {
  if (value === null) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null
}

function toStatus(value: string | null): StatusFilter {
  return POST_STATUSES.find((status) => status === value) ?? 'all'
}

export function parseFilters(params: URLSearchParams): RequestFilters {
  const limit = toPositiveInt(params.get('limit'))
  return {
    status: toStatus(params.get('status')),
    city: (params.get('city') ?? '').slice(0, CITY_MAX_LENGTH),
    categoryId: params.get('categoryId') ?? '',
    page: toPositiveInt(params.get('page')) ?? 1,
    limit: LIMIT_OPTIONS.some((option) => option === limit) && limit !== null ? limit : DEFAULT_LIMIT,
  }
}

/** Writes filters to the URL, omitting defaults to keep links short. */
export function toSearchParams(filters: RequestFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.city) params.set('city', filters.city)
  if (filters.categoryId) params.set('categoryId', filters.categoryId)
  if (filters.page > 1) params.set('page', String(filters.page))
  if (filters.limit !== DEFAULT_LIMIT) params.set('limit', String(filters.limit))
  return params
}

export function toQuery(filters: RequestFilters): AdminPostsQuery {
  const query: AdminPostsQuery = { page: filters.page, limit: filters.limit }
  if (filters.status !== 'all') query.status = filters.status
  if (filters.city) query.city = filters.city
  if (filters.categoryId) query.categoryId = filters.categoryId
  return query
}

export function hasActiveFilters(filters: RequestFilters): boolean {
  return filters.status !== 'all' || filters.city !== '' || filters.categoryId !== ''
}
