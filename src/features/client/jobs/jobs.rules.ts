import type { ClientJobAction, JobLifecyclePost, JobStatus } from './jobs.types.ts'

const statusLabels: Record<Exclude<JobStatus, 'open'>, string> = {
  assigned: 'Provider assigned',
  on_the_way: 'Provider on the way',
  in_progress: 'Work in progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const clientActions: Record<Exclude<JobStatus, 'open'>, readonly ClientJobAction[]> = {
  assigned: ['cancelAndReopen', 'completeAndRate'],
  on_the_way: ['cancelAndReopen', 'completeAndRate'],
  in_progress: ['completeAndRate'],
  completed: [],
  cancelled: [],
}

export function getJobStatusLabel({ status, isExpired, offersCount }: JobLifecyclePost): string {
  if (status !== 'open') return statusLabels[status]
  if (isExpired) return 'Expired'
  return offersCount > 0 ? 'Offers received' : 'Waiting for providers'
}

export function getClientJobActions({ status, isExpired }: JobLifecyclePost): readonly ClientJobAction[] {
  if (status !== 'open') return clientActions[status]
  return isExpired ? ['cancelPost'] : ['manageOffers', 'cancelPost']
}
