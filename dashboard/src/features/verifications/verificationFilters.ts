import type { AdminVerificationsQuery } from '../../api/verificationsApi'

export type StatusFilter = 'pending' | 'verified' | 'rejected' | 'unverified' | 'all'

export interface VerificationFilters {
  status: StatusFilter
  page: number
  limit: number
  sort: NonNullable<AdminVerificationsQuery['sort']>
}

/** Tabs in display order (Pending first: it is the default queue). */
export const STATUS_TABS: readonly { value: StatusFilter; labelKey: string }[] = [
  { value: 'pending', labelKey: 'verification.pending' },
  { value: 'verified', labelKey: 'verification.verified' },
  { value: 'rejected', labelKey: 'verification.rejected' },
  { value: 'unverified', labelKey: 'verification.unverified' },
  { value: 'all', labelKey: 'common.all' },
]

/** Page sizes allowed by the API (limit 1..50). */
export const LIMIT_OPTIONS = [10, 20, 50] as const
export const DEFAULT_LIMIT = 20
export const DEFAULT_FILTERS: VerificationFilters = { status: 'pending', page: 1, limit: DEFAULT_LIMIT, sort: 'oldest' }

function toPositiveInt(value: string | null): number | null {
  if (value === null) return null
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null
}

export function parseFilters(params: URLSearchParams): VerificationFilters {
  const status = params.get('status')
  const limit = toPositiveInt(params.get('limit'))
  return {
    sort: params.get('sort') === 'newest' ? 'newest' : 'oldest',
    status: STATUS_TABS.find((tab) => tab.value === status)?.value ?? DEFAULT_FILTERS.status,
    page: toPositiveInt(params.get('page')) ?? 1,
    limit: LIMIT_OPTIONS.some((option) => option === limit) && limit !== null ? limit : DEFAULT_LIMIT,
  }
}

/** Writes filters to the URL, omitting defaults (the default tab is Pending). */
export function toSearchParams(filters: VerificationFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.status !== DEFAULT_FILTERS.status) params.set('status', filters.status)
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('sort', filters.sort)
  if (filters.page > 1) params.set('page', String(filters.page))
  if (filters.limit !== DEFAULT_LIMIT) params.set('limit', String(filters.limit))
  return params
}

export function toQuery(filters: VerificationFilters): AdminVerificationsQuery {
  return filters
}
