import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_FILTERS, hasActiveFilters, parseFilters, toQuery, toSearchParams } from './moderationFilters'
import type { ModerationFilters } from './moderationFilters'

/** Moderation filters kept in the URL (type, adminStatus, page, limit) plus the API query derived from them. */
export function useModerationFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])

  const updateFilters = useCallback(
    (patch: Partial<ModerationFilters>) => {
      // Any filter change goes back to page 1 unless a page is given explicitly.
      setSearchParams(toSearchParams({ ...filters, page: 1, ...patch }), { replace: true })
    },
    [filters, setSearchParams],
  )

  const clearFilters = () => {
    setSearchParams(toSearchParams({ ...DEFAULT_FILTERS, limit: filters.limit }), { replace: true })
  }

  const query = useMemo(() => toQuery(filters), [filters])

  return { filters, query, updateFilters, clearFilters, showingFilters: hasActiveFilters(filters) }
}