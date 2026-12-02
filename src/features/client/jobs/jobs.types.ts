import type { PostStatus } from '../posts/posts.types'

export type JobStatus = PostStatus

export interface JobLifecyclePost {
  id: string
  status: JobStatus
  isExpired: boolean
  offersCount: number
  timingType?: 'asap' | 'scheduled'
  expiresAt?: string | null
  assignedAt?: string | null
  departedAt?: string | null
  startedAt?: string | null
  completedAt?: string | null
  assignedProviderId?: string | null
  acceptedAmount?: number | null
  providerContact?: { providerId: string; phone?: string | null } | null
}

export type JobDetailsSource = (postId: string, signal: AbortSignal) => Promise<JobLifecyclePost>

export interface CancelAndReopenInput {
  reason: string
  newExpiresAt?: string
}

export type CancelAndReopenSource = (
  postId: string,
  input: CancelAndReopenInput,
) => Promise<JobLifecyclePost>

export type ClientJobAction = 'manageOffers' | 'cancelPost' | 'cancelAndReopen' | 'completeAndRate'
