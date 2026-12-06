import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { jobLifecycleMutationKey, replaceJobDetails } from '../jobs/jobs.queries.ts'
import type { jobDetailsOptions } from '../jobs/jobs.queries.ts'
import { getClientJobActions } from '../jobs/jobs.rules.ts'
import type { JobLifecyclePost } from '../jobs/jobs.types.ts'
import { providerProfileKey } from '../providers/providers.queries.ts'
import { validateReview } from './reviews.schema.ts'
import type { CompleteAndRateInput, CompleteAndRateSource } from './reviews.types.ts'
import { z } from 'zod'
import { ApiError } from '../../../shared/api/apiError.ts'
import { isConflict } from '../../../shared/api/isConflict.ts'
import { pick } from '../../../shared/i18n/i18n.ts'

const conflictBody = z.object({ error: z.object({ message: z.string().trim().min(1) }) })

function completionConflictMessage(error: unknown) {
  if (!isConflict(error)) return undefined
  if (error instanceof ApiError && error.details.kind === 'http') {
    const body = conflictBody.safeParse(error.details.body)
    if (body.success) return body.data.error.message
  }
  return pick('تغيّرت حالة المهمة. راجع التفاصيل المحدّثة قبل إنهائها.', 'The job changed. Review the updated details before completing it.')
}

export function createCompletionRequest(postId: string, input: CompleteAndRateInput, source: CompleteAndRateSource) {
  let pendingInput: CompleteAndRateInput | undefined = validateReview(input)
  const rating = pendingInput.rating

  return {
    postId,
    rating,
    send: async () => {
      // Mutation variables contain only public fields and these one-shot callbacks.
      const payload = pendingInput
      pendingInput = undefined
      if (!payload) throw new Error('The completion request has already been used.')
      return source(postId, payload)
    },
    clearPrivateNote: () => { pendingInput = undefined },
  }
}

type JobQuery = ReturnType<typeof jobDetailsOptions>

export function completeAndRateOptions(
  client: QueryClient,
  details: JobQuery,
  relatedQueryKeys: readonly QueryKey[],
) {
  return {
    mutationKey: jobLifecycleMutationKey(details.queryKey),
    retry: false,
    gcTime: 0,
    meta: { sensitive: true },
    mutationFn: async (request: ReturnType<typeof createCompletionRequest>) => {
      try {
        const latest = await client.fetchQuery({ ...details, staleTime: 0 })
        if (latest.id !== request.postId || !getClientJobActions(latest).includes('completeAndRate')) {
          throw new Error(pick('لم يعد بالإمكان إنهاء هذه المهمة.', 'This job is no longer available for completion.'))
        }

        const queryKeys = latest.assignedProviderId
          ? [...relatedQueryKeys, providerProfileKey(latest.assignedProviderId)]
          : relatedQueryKeys
        const refreshRelated = () => Promise.all(queryKeys.map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ))
        // Keep raw gateway errors out of mutation state. They may contain the request body.
        const result = await request.send().then(
          (post) => ({ ok: true as const, post }),
          (error: unknown) => ({ ok: false as const, message: completionConflictMessage(error) }),
        )

        if (!result.ok || result.post.id !== latest.id || result.post.status !== 'completed') {
          await Promise.all([
            client.invalidateQueries({ queryKey: details.queryKey, exact: true, refetchType: 'all' }),
            refreshRelated(),
          ])
          throw new Error((!result.ok && result.message) ||
            pick('تعذّر تأكيد إنهاء المهمة. تحقّق من حالتها الحالية قبل المحاولة مجددًا.', 'Could not confirm job completion. Check its current status before trying again.'))
        }

        await replaceJobDetails(client, details.queryKey, result.post)
        await refreshRelated()
        return request.rating
      } finally {
        request.clearPrivateNote()
      }
    },
  }
}

export function useCompleteAndRate(
  details: JobQuery,
  source: CompleteAndRateSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  const client = useQueryClient()
  const options = completeAndRateOptions(client, details, relatedQueryKeys)
  const mutation = useMutation(options)

  async function submit(post: JobLifecyclePost, input: CompleteAndRateInput): Promise<boolean> {
    if (getClientJobActions(post).includes('completeAndRate')
      && client.isMutating({ mutationKey: options.mutationKey, exact: true }) === 0) {
      try {
        await mutation.mutateAsync(createCompletionRequest(post.id, input, source))
        return true
      } catch { return false }
    }
    return false
  }

  return { submit, isPending: mutation.isPending, error: mutation.error, rating: mutation.data, reset: mutation.reset }
}
