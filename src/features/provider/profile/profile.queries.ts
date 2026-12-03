import { queryOptions, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { useProviderAccountId } from '../useProviderAccountId'
import { getProviderProfile, resolveOwnProfileId } from './profile.api'

export const ownProfileKey = (accountId: string, profileId: string | null) =>
  [...queryKeys.providerAccount(accountId), 'profile', profileId] as const

export function ownProfileOptions(accountId: string, profileId: string | null) {
  return queryOptions({
    queryKey: ownProfileKey(accountId, profileId),
    enabled: Boolean(accountId && profileId),
    queryFn: ({ signal }) => getProviderProfile(accountId, profileId ?? '', signal),
    refetchInterval: query => query.state.status !== 'error' && query.state.data?.verification.verificationStatus === 'pending' ? 30_000 : false,
  })
}

export function useOwnProviderProfile() {
  const accountId = useProviderAccountId()
  const profileId = resolveOwnProfileId(accountId)
  const query = useQuery(ownProfileOptions(accountId, profileId))
  return { query, accountId, profileId }
}
