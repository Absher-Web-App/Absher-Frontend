import { queryOptions, useQuery } from '@tanstack/react-query'
import { useSession } from '../../../app/providers/session.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { fetchEarnings } from './earnings.api.ts'
import { getEarningView } from './earnings.rules.ts'
import type { EarningsPage, EarningsParams, EarningsSource } from './earnings.types.ts'

/** One page size for the Earnings page and the dashboard, so they share a cache entry. */
export const EARNINGS_PAGE_SIZE = 10

/**
 * While a completed job's release is still queued, re-check every 10 seconds;
 * stop as soon as nothing is pending. (Proposed policy: there is no push API.)
 */
export const RELEASE_PENDING_POLL_MS = 10_000

export function earningsPollInterval(page: EarningsPage | undefined): number | false {
  return page?.items.some(entry => getEarningView(entry) === 'release_pending') ? RELEASE_PENDING_POLL_MS : false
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
  const session = useSession()
  const providerId = session.status === 'authenticated' && session.user.role === 'provider' ? session.user.id : ''
  return useQuery({
    ...earningsOptions(providerId, params, source),
    enabled: Boolean(providerId),
    refetchInterval: query => earningsPollInterval(query.state.data),
  })
}
