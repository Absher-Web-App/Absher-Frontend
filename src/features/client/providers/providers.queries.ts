import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchProviderProfile } from './providers.api.ts'
import type { ProviderProfileSource } from './providers.types.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'

export function providerProfileKey(providerId: string) {
  return queryKeys.providerProfile(providerId)
}

export function providerProfileOptions(providerId: string, source: ProviderProfileSource) {
  return queryOptions({
    queryKey: providerProfileKey(providerId),
    queryFn: ({ signal }) => fetchProviderProfile(source, providerId, signal),
  })
}

export function useProviderProfile(providerId: string, source: ProviderProfileSource) {
  return useQuery(providerProfileOptions(providerId, source))
}
