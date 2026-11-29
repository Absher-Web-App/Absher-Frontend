import type { JobLifecyclePost } from '../jobs/jobs.types.ts'

export interface CompleteAndRateInput {
  rating: number
  privateNote?: string
}

export type CompleteAndRateSource = (
  postId: string,
  input: CompleteAndRateInput,
) => Promise<JobLifecyclePost>
