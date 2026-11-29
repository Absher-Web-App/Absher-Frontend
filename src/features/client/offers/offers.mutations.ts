import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { postOffersKey } from './offers.queries.ts'
import type { OfferActionSource, OfferDecision } from './offers.types.ts'
import { useSession } from '../../../app/providers/session.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { jobLifecycleMutationKey } from '../jobs/jobs.queries.ts'

function offerActionKey(clientId: string, postId: string) {
  return jobLifecycleMutationKey(queryKeys.clientJob(clientId, postId))
}

export function offerActionOptions(
  client: QueryClient,
  clientId: string,
  postId: string,
  source: OfferActionSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  return {
    mutationKey: offerActionKey(clientId, postId),
    retry: false,
    mutationFn: async (decision: OfferDecision) => {
      try {
        await source(postId, decision)
      } finally {
        // Refresh after conflicts or ambiguous failures as well as success.
        await Promise.all([postOffersKey(clientId, postId), ...relatedQueryKeys].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ))
      }
    },
  }
}

export function submitOfferAction(
  client: QueryClient,
  clientId: string,
  postId: string,
  submit: (decision: OfferDecision) => void,
  decision: OfferDecision,
) {
  // Read the mutation cache synchronously. React may not have rendered the
  // disabled buttons yet when a second click is dispatched.
  if (client.isMutating({ mutationKey: offerActionKey(clientId, postId), exact: true }) === 0) {
    submit(decision)
  }
}

export function useOfferActions(
  postId: string,
  source: OfferActionSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  const client = useQueryClient()
  const session = useSession()
  const clientId = session.status === 'authenticated' ? session.user.id : ''
  const mutation = useMutation(offerActionOptions(client, clientId, postId, source, relatedQueryKeys))
  const isSubmitting = useIsMutating({ mutationKey: offerActionKey(clientId, postId), exact: true }) > 0

  return {
    isSubmitting,
    error: mutation.error,
    reset: mutation.reset,
    submit: (decision: OfferDecision) => {
      if (clientId) submitOfferAction(client, clientId, postId, mutation.mutate, decision)
    },
  }
}
