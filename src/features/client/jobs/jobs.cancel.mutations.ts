import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { getCancellationPolicy, isExpiredAsap, validateCancellation } from './jobs.cancel.rules.ts'
import { jobLifecycleMutationKey, replaceJobDetails } from './jobs.queries.ts'
import type { jobDetailsOptions } from './jobs.queries.ts'
import type { CancelAndReopenInput, CancelAndReopenSource, JobLifecyclePost } from './jobs.types.ts'

import { isConflict } from '../../../shared/api/isConflict.ts'
import { pick } from '../../../shared/i18n/i18n.ts'

type JobQuery = ReturnType<typeof jobDetailsOptions>

const jobChanged = () => pick('تغيّرت حالة المهمة. راجع التفاصيل المحدّثة قبل الإلغاء.', 'The job changed. Review the updated details before cancelling.')
interface CancellationRequest {
  postId: string
  policy: NonNullable<ReturnType<typeof getCancellationPolicy>>
  expiredAsap: boolean
  acceptedAmount?: number | null
  input: CancelAndReopenInput
}

export function cancelAndReopenOptions(
  client: QueryClient,
  details: JobQuery,
  source: CancelAndReopenSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  async function refreshRelated() {
    await Promise.all(relatedQueryKeys.map((queryKey) => client.invalidateQueries({ queryKey })))
  }

  return {
    mutationKey: jobLifecycleMutationKey(details.queryKey),
    retry: false,
    gcTime: 0,
    meta: { sensitive: true },
    mutationFn: async (request: CancellationRequest) => {
      const latest = await client.fetchQuery({ ...details, staleTime: 0 })
      if (latest.id !== request.postId || getCancellationPolicy(latest) !== request.policy
        || isExpiredAsap(latest) !== request.expiredAsap || latest.acceptedAmount !== request.acceptedAmount) {
        throw new Error(jobChanged())
      }

      const input = validateCancellation(latest, request.input)
      let updated: JobLifecyclePost
      try {
        updated = await source(latest.id, input)
      } catch (error) {
        await Promise.all([
          client.invalidateQueries({ queryKey: details.queryKey, exact: true, refetchType: 'all' }),
          refreshRelated(),
        ])
        const message = isConflict(error)
          ? jobChanged()
          : pick('تعذّر إلغاء المهمة. تحقّق من حالتها قبل المحاولة مجددًا.', 'Could not cancel the job. Check its status before trying again.')
        throw new Error(message, { cause: error })
      }

      if (updated.id !== latest.id) throw new Error(pick('أعاد الخادم مهمة مختلفة. حدّث الصفحة وراجع حالة الطلب.', 'The server returned a different job. Refresh and check the request status.'))
      await replaceJobDetails(client, details.queryKey, updated)
      await refreshRelated()
    },
  }
}

export function useCancelAndReopen(
  details: JobQuery,
  source: CancelAndReopenSource,
  relatedQueryKeys: readonly QueryKey[],
) {
  const client = useQueryClient()
  const options = cancelAndReopenOptions(client, details, source, relatedQueryKeys)
  const mutation = useMutation(options)

  function submit(post: JobLifecyclePost, input: CancelAndReopenInput, expiredAsap: boolean) {
    const policy = getCancellationPolicy(post)
    if (policy && client.isMutating({ mutationKey: options.mutationKey, exact: true }) === 0) {
      mutation.mutate({ postId: post.id, policy, expiredAsap, acceptedAmount: post.acceptedAmount, input })
    }
  }

  return { submit, isPending: mutation.isPending, error: mutation.error, reset: mutation.reset }
}
