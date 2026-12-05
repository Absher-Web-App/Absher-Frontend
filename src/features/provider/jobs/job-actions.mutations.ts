import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { useProviderAccountId } from '../useProviderAccountId.ts'
import { ApiError } from '../../../shared/api/apiError.ts'
import { pick } from '../../../shared/i18n/i18n.ts'
import { isConflict } from '../../../shared/api/isConflict.ts'
import { queryKeys } from '../../../shared/lib/queryKeys.ts'
import { canPerformJobAction } from './jobs.rules.ts'
import type { JobAction } from './jobs.rules.ts'
import type { ActiveJob, JobActionSource } from './jobs.types.ts'

export interface JobActionRequest {
  job: ActiveJob
  action: JobAction
}

/** One job action at a time per provider account. */
export function jobActionMutationKey(providerId: string) {
  return [...queryKeys.providerAccount(providerId), 'job-action'] as const
}

/** Turns a failed job action into a message the provider can act on. */
export function describeJobActionError(error: unknown): string {
  if (isConflict(error)) {
    return pick(
      'تغيّر هذا العمل قبل حفظ تحديثك؛ ربما ألغاه العميل أو أكمله. تظهر الآن أحدث التفاصيل.',
      'This job changed before your update was saved. The client may have cancelled or completed it. The latest details are now shown.',
    )
  }
  if (error instanceof ApiError) {
    if (error.details.kind === 'network') {
      return pick(
        'تعذّر الوصول إلى الخادم، وربما لم يُحفظ تحديثك. تحقّق من حالة العمل قبل المحاولة مجددًا.',
        'Could not reach the server. Your update may not have been saved. Check the job status before trying again.',
      )
    }
    if (error.details.kind === 'http' && error.details.status === 403) return pick('لا يحدّث هذا العمل إلا مزوّد الخدمة الذي اختاره العميل.', 'Only the provider chosen for this job can update it.')
    if (error.details.kind === 'http' && error.details.status === 404) return pick('هذا العمل لم يعد متاحًا.', 'This job is no longer available.')
  }
  return pick('تعذّر تحديث العمل. تحقّق من حالته قبل المحاولة مجددًا.', 'Could not update the job. Check its status before trying again.')
}

export function jobActionOptions(client: QueryClient, providerId: string, source: JobActionSource) {
  return {
    mutationKey: jobActionMutationKey(providerId),
    // Never replay a state change blindly; the provider decides after seeing fresh data.
    retry: false,
    mutationFn: async ({ job, action }: JobActionRequest) => {
      if (!canPerformJobAction(job, action)) {
        throw new Error(pick('هذه الخطوة غير متاحة لهذا العمل حاليًا.', 'This step is not available for the job right now.'))
      }
      try {
        await source(job.post.id, action)
      } catch (error) {
        throw new Error(describeJobActionError(error), { cause: error })
      } finally {
        // Refetch offers, jobs and the dashboard after success, conflicts and
        // ambiguous failures alike. Awaiting keeps the mutation pending until
        // fresh data is in, so the button cannot be pressed on stale state.
        await client.invalidateQueries({ queryKey: queryKeys.providerAccount(providerId) })
      }
    },
  }
}

/** Reads the mutation cache synchronously, so a fast double click sends one request. */
export function submitJobAction(
  client: QueryClient,
  providerId: string,
  mutate: (request: JobActionRequest) => void,
  request: JobActionRequest,
) {
  if (client.isMutating({ mutationKey: jobActionMutationKey(providerId), exact: true }) === 0) {
    // The mutation cache keeps its variables; never copy client contact into it.
    mutate({ ...request, job: { ...request.job, clientContact: null } })
  }
}

export function useJobAction(source: JobActionSource) {
  const client = useQueryClient()
  const providerId = useProviderAccountId()
  const mutation = useMutation(jobActionOptions(client, providerId, source))
  const isSubmitting = useIsMutating({ mutationKey: jobActionMutationKey(providerId), exact: true }) > 0

  return {
    isSubmitting,
    error: mutation.error,
    lastSuccess: mutation.isSuccess ? mutation.variables : undefined,
    reset: mutation.reset,
    submit: (request: JobActionRequest) => {
      if (providerId) submitJobAction(client, providerId, mutation.mutate, request)
    },
  }
}
