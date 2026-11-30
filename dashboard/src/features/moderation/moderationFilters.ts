import type { AdminModerationQuery, ModerationType } from '../../api/moderationApi'
import type { AdminStatus } from '../../api/types'

export type TypeFilter = 'all' | ModerationType
export type StatusFilter = 'all' | AdminStatus

export interface ModerationFilters {
  type: TypeFilter
  status: StatusFilter
  page: number
  limit: number
}

/** Page sizes allowed by the API (limit 1..50). */
export const LIMIT_OPTIONS = [10, 20, 50] as const
export const DEFAULT_LIMIT = 20

export const ADMIN_STATUSES: readonly AdminStatus[] = ['unread', 'reviewed', 'action_taken']

export const DEFAULT_FILTERS: ModerationFilters = { type: 'all', status: 'all', page: 1, limit: DEFAULT_LIMIT }

function toPositiveInt(value: string | null): number | null {
  if (value === null) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null
}

/** URL params mirror the API names (type, adminStatus, page, limit), so links like ?adminStatus=unread work. */
export function parseFilters(params: URLSearchParams): ModerationFilters {
  const type = params.get('type')
  const limit = toPositiveInt(params.get('limit'))
  return {
    type: type === 'admin_note' || type === 'cancellation' ? type : 'all',
    status: ADMIN_STATUSES.find((status) => status === params.get('adminStatus')) ?? 'all',
    page: toPositiveInt(params.get('page')) ?? 1,
    limit: LIMIT_OPTIONS.some((option) => option === limit) && limit !== null ? limit : DEFAULT_LIMIT,
  }
}

/** Writes filters to the URL, omitting defaults to keep links short. */
export function toSearchParams(filters: ModerationFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.type !== 'all') params.set('type', filters.type)
  if (filters.status !== 'all') params.set('adminStatus', filters.status)
  if (filters.page > 1) params.set('page', String(filters.page))
  if (filters.limit !== DEFAULT_LIMIT) params.set('limit', String(filters.limit))
  return params
}

export function toQuery(filters: ModerationFilters): AdminModerationQuery {
  const query: AdminModerationQuery = { page: filters.page, limit: filters.limit }
  if (filters.type !== 'all') query.type = filters.type
  if (filters.status !== 'all') query.adminStatus = filters.status
  return query
}

export function hasActiveFilters(filters: ModerationFilters): boolean {
  return filters.type !== 'all' || filters.status !== 'all'
}
