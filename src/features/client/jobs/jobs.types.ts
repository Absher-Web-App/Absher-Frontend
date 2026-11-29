export type JobStatus = 'open' | 'assigned' | 'on_the_way' | 'in_progress' | 'completed' | 'cancelled'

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
