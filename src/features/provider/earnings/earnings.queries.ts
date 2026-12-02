import { queryOptions, useQuery } from '@tanstack/react-query'
import { useProviderAccountId } from '../useProviderAccountId.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { fetchEarnings } from './earnings.api.ts'
import type { EarningsPage, EarningsParams, EarningsSource } from './earnings.types.ts'

/** One page size for the Earnings page and the dashboard, so they share a cache entry. */
export const EARNINGS_PAGE_SIZE = 10

/**
 * Re-check held money every 10 seconds, including while a client may complete
 * or cancel elsewhere. Stop when no visible records await settlement.
 */
export const RELEASE_PENDING_POLL_MS = 10_000

export function earningsPollInterval(page: EarningsPage | undefined): number | false {
  return page?.items.some(entry => entry.status === 'held') ? RELEASE_PENDING_POLL_MS : false
}

/** Prefix for every earnings page. Job actions invalidate it via providerAccount. */
export const earningsKey = queryKeys.providerEarnings

export function earningsOptions(providerId: string, { page, pageSize }: EarningsParams, source: EarningsSource) {
  return queryOptions({
    queryKey: queryKeys.providerEarningsList(providerId, { page, pageSize }),
    queryFn: ({ signal }) => fetchEarnings(source, { page, pageSize }, signal),
  })
}

export function useEarnings(params: EarningsParams, source: EarningsSource) {
  const providerId = useProviderAccountId()
  return useQuery({
    ...earningsOptions(providerId, params, source),
    enabled: Boolean(providerId),
    refetchInterval: query => query.state.status === 'error' ? false : earningsPollInterval(query.state.data),
  })
}
