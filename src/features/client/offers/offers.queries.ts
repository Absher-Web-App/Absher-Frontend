import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchPostOffers } from './offers.api.ts'
import type { PostOffersParams, PostOffersSource } from './offers.types.ts'

export function postOffersKey(postId: string) {
  return ['client', 'offers', postId] as const
}

export function postOffersOptions(
  { postId, page, pageSize, sort }: PostOffersParams,
  source: PostOffersSource,
) {
  return queryOptions({
    queryKey: [...postOffersKey(postId), { page, pageSize, sort }] as const,
    queryFn: ({ signal }) =>
      fetchPostOffers(source, { postId, page, pageSize, sort }, signal),
  })
}

export function usePostOffers(params: PostOffersParams, source: PostOffersSource) {
  return useQuery(postOffersOptions(params, source))
}
