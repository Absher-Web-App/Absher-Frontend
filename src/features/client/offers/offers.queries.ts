import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchPostOffers } from './offers.api.ts'
import type { PostOffersParams, PostOffersSource } from './offers.types.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { useSession } from '../../../app/providers/session.ts'
import { ACTIVE_REFRESH_MS } from '../../../shared/lib/refresh.ts'

export function postOffersKey(clientId: string, postId: string) {
  return queryKeys.postOffers(clientId, postId)
}

export function postOffersOptions(
  clientId: string,
  { postId, page, pageSize, sort }: PostOffersParams,
  source: PostOffersSource,
) {
  return queryOptions({
    queryKey: queryKeys.postOffersList(clientId, postId, { page, pageSize, sort }),
    queryFn: ({ signal }) =>
      fetchPostOffers(source, { postId, page, pageSize, sort }, signal),
  })
}

export function usePostOffers(params: PostOffersParams, source: PostOffersSource, active = true) {
  const session = useSession()
  const clientId = session.status === 'authenticated' && session.user.role === 'client' ? session.user.id : ''
  return useQuery({ ...postOffersOptions(clientId, params, source), enabled: Boolean(clientId),
    refetchInterval: query => active && query.state.status !== 'error' ? ACTIVE_REFRESH_MS : false })
}
