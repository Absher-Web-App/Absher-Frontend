import { queryOptions, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { useProviderAccountId } from '../useProviderAccountId'
import { canReadProviderPost, getPublicPost, validPostId } from './postDetails.api'

export const publicPostKey = (accountId: string, postId: string) => [...queryKeys.providerAccount(accountId), 'post', postId] as const

export function publicPostOptions(accountId: string, postId: string) {
  return queryOptions({
    queryKey: publicPostKey(accountId, postId),
    enabled: Boolean(accountId && validPostId(postId) && canReadProviderPost),
    queryFn: ({ signal }) => getPublicPost(accountId, postId, signal),
  })
}

export function usePublicPost(postId: string) {
  return useQuery(publicPostOptions(useProviderAccountId(), postId))
}
