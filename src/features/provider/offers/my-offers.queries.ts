import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchMyOffers } from './my-offers.api.ts'
import type { MyOffersParams, MyOffersSource } from './offers.types.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { useProviderAccountId } from '../useProviderAccountId.ts'
import { ACTIVE_REFRESH_MS, needsActiveRefresh } from '../../../shared/lib/refresh.ts'

/** Prefix for every page of the provider's own offers; use it to invalidate after mutations. */
export const myOffersKey = queryKeys.providerOffers

export function myOffersOptions(
  providerId: string,
  { page, pageSize }: MyOffersParams,
  source: MyOffersSource,
) {
  return queryOptions({
    queryKey: queryKeys.providerOffersList(providerId, { page, pageSize }),
    queryFn: ({ signal }) => fetchMyOffers(source, { page, pageSize }, signal),
    refetchInterval: query => query.state.status !== 'error' && query.state.data?.items.some(offer => needsActiveRefresh(offer.post.status) && ['pending', 'accepted'].includes(offer.status)) ? ACTIVE_REFRESH_MS : false,
  })
}

export function useMyOffers(params: MyOffersParams, source: MyOffersSource) {
  const providerId = useProviderAccountId()
  return useQuery({ ...myOffersOptions(providerId, params, source), enabled: Boolean(providerId) })
}
