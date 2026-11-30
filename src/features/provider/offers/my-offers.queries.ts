import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchMyOffers } from './my-offers.api.ts'
import type { MyOffersParams, MyOffersSource } from './offers.types.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { useSession } from '../../../app/providers/session.ts'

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
  })
}

export function useMyOffers(params: MyOffersParams, source: MyOffersSource) {
  const session = useSession()
  const providerId = session.status === 'authenticated' && session.user.role === 'provider' ? session.user.id : ''
  return useQuery({ ...myOffersOptions(providerId, params, source), enabled: Boolean(providerId) })
}
