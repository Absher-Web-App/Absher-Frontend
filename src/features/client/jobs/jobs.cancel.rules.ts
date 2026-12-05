import { pick } from '../../../shared/i18n/i18n.ts'
import { getClientJobActions } from './jobs.rules.ts'
import type { CancelAndReopenInput, JobLifecyclePost } from './jobs.types.ts'

export function getCancellationPolicy(post: JobLifecyclePost) {
  if (!getClientJobActions(post).includes('cancelAndReopen')) return null
  return post.status === 'assigned' ? 'fullRefund' : 'splitHalf'
}

export function isExpiredAsap(post: JobLifecyclePost, now = Date.now()): boolean {
  return post.timingType === 'asap'
    && (post.isExpired || Date.parse(post.expiresAt ?? '') <= now)
}

export function validateCancellation(
  post: JobLifecyclePost,
  input: CancelAndReopenInput,
  now = Date.now(),
): CancelAndReopenInput {
  if (!getCancellationPolicy(post)) throw new Error(pick('لا يمكن إلغاء هذه المهمة.', 'Cancellation is unavailable for this job.'))

  const reason = input.reason.trim()
  if (!reason) throw new Error(pick('اكتب سبب الإلغاء.', 'Enter a reason for cancellation.'))

  if (!isExpiredAsap(post, now) || !input.newExpiresAt?.trim()) return { reason }

  const expireAt = Date.parse(input.newExpiresAt)
  if (!Number.isFinite(expireAt) || expireAt <= now) {
    throw new Error(pick('اختر موعد انتهاء جديدًا في المستقبل.', 'Choose a new expiry in the future.'))
  }

  return { reason, newExpiresAt: new Date(expireAt).toISOString() }
}
