import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { assertProviderAccount } from '../providerSession'
import { updateProviderProfile } from './profile.api'
import { ownProfileKey } from './profile.queries'
import type { ProfileUpdate } from './profile.schema'

export function updateProfileOptions(cache: QueryClient, accountId: string, profileId: string) {
  return {
    mutationFn: (input: ProfileUpdate) => updateProviderProfile(accountId, input),
    retry: false as const,
    onSettled: async () => {
      // A late response from an old account must not refill cleared query caches.
      try { assertProviderAccount(accountId) } catch { return }
      await Promise.all([
        cache.invalidateQueries({ queryKey: ownProfileKey(accountId, profileId), exact: true }),
        cache.invalidateQueries({ queryKey: queryKeys.providerProfile(profileId), exact: true }),
      ])
    },
  }
}

export function useUpdateProviderProfile(accountId: string, profileId: string) {
  return useMutation(updateProfileOptions(useQueryClient(), accountId, profileId))
}
