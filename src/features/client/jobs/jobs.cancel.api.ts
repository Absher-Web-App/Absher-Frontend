import type { CancelAndReopenInput, CancelAndReopenSource, JobLifecyclePost } from './jobs.types.ts'

export function createCancelAndReopenSource(
  post: (path: string, input: CancelAndReopenInput) => Promise<JobLifecyclePost>,
): CancelAndReopenSource {
  return (postId, input) => post(`/v1/posts/${encodeURIComponent(postId)}/cancel-and-reopen`, input)
}
