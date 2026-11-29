import type { JobLifecyclePost } from '../jobs/jobs.types.ts'
import type { CompleteAndRateInput, CompleteAndRateSource } from './reviews.types.ts'

export function createCompleteAndRateSource(
  post: (path: string, input: CompleteAndRateInput) => Promise<JobLifecyclePost>,
): CompleteAndRateSource {
  return (postId, input) => post(`/v1/posts/${encodeURIComponent(postId)}/complete`, input)
}
