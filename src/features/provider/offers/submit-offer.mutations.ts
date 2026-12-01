import { queryOptions, useIsMutating, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { publicPostKey } from '../feed/postDetails.queries'
import type { PublicPost } from '../feed/feed.types'
import { assertProviderAccount } from '../providerSession'
import { canSubmitProviderOffer, getOfferEligibility, submitProviderOffer } from './submit-offer.api'
import type { OfferEligibility } from './offers.types'
import type { SubmitOfferInput } from './offer.schema'

export const offerEligibilityKey = (accountId: string, postId: string) => [...queryKeys.providerAccount(accountId), 'offerEligibility', postId] as const
export const submitOfferKey = (accountId: string, postId: string) => [...queryKeys.providerAccount(accountId), 'submitOffer', postId] as const

export function offerEligibilityOptions(accountId: string, postId: string) {
  return queryOptions({ queryKey: offerEligibilityKey(accountId, postId), enabled: Boolean(accountId && postId && canSubmitProviderOffer),
    queryFn: ({ signal }) => getOfferEligibility(accountId, postId, signal) })
}

export function submitOfferOptions(cache: QueryClient, accountId: string, post: PublicPost, eligibility: OfferEligibility) {
  return {
    mutationKey: submitOfferKey(accountId, post.id), retry: false as const,
    mutationFn: (input: SubmitOfferInput) => submitProviderOffer(accountId, post, eligibility, input),
    onSettled: async () => {
      try { assertProviderAccount(accountId) } catch { return }
      // Also reconcile 403/409 and uncertain outcomes. Never optimistically modify counts/status.
      await Promise.all([
        cache.invalidateQueries({ queryKey: publicPostKey(accountId, post.id), exact: true }),
        cache.invalidateQueries({ queryKey: offerEligibilityKey(accountId, post.id), exact: true }),
        cache.invalidateQueries({ queryKey: [...queryKeys.providerAccount(accountId), 'feed'] }),
        cache.invalidateQueries({ queryKey: queryKeys.providerOffers(accountId) }),
        cache.invalidateQueries({ queryKey: queryKeys.providerActiveJobs(accountId) }),
      ])
    },
  }
}

export function useOfferEligibility(accountId: string, postId: string) { return useQuery(offerEligibilityOptions(accountId, postId)) }
export function useSubmitProviderOffer(accountId: string, post: PublicPost, eligibility: OfferEligibility) {
  const mutation = useMutation(submitOfferOptions(useQueryClient(), accountId, post, eligibility))
  const submitting = useIsMutating({ mutationKey: submitOfferKey(accountId, post.id), exact: true }) > 0
  return { mutation, submitting }
}
