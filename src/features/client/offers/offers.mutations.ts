import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { postOffersKey } from './offers.queries.ts'
import type { OfferActionSource, OfferDecision } from './offers.types.ts'

function offerActionKey(postId: string) {
  return [...postOffersKey(postId), 'action'] as const
}

export function offerActionOptions(
  client: QueryClient,
  postId: string,
  source: OfferActionSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  return {
    mutationKey: offerActionKey(postId),
    retry: false,
    mutationFn: async (decision: OfferDecision) => {
      try {
        await source(postId, decision)
      } finally {
        // Refresh after conflicts or ambiguous failures as well as success.
        await Promise.all([postOffersKey(postId), ...relatedQueryKeys].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ))
      }
    },
  }
}

export function submitOfferAction(
  client: QueryClient,
  postId: string,
  submit: (decision: OfferDecision) => void,
  decision: OfferDecision,
) {
  // Read the mutation cache synchronously. React may not have rendered the
  // disabled buttons yet when a second click is dispatched.
  if (client.isMutating({ mutationKey: offerActionKey(postId), exact: true }) === 0) {
    submit(decision)
  }
}

export function useOfferActions(
  postId: string,
  source: OfferActionSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  const client = useQueryClient()
  const mutation = useMutation(offerActionOptions(client, postId, source, relatedQueryKeys))
  const isSubmitting = useIsMutating({ mutationKey: offerActionKey(postId), exact: true }) > 0

  return {
    isSubmitting,
    error: mutation.error,
    reset: mutation.reset,
    submit: (decision: OfferDecision) => submitOfferAction(client, postId, mutation.mutate, decision),
  }
}
