import type { ClientJobAction, JobLifecyclePost, JobStatus } from './jobs.types.ts'
import { isOpenPostExpired, postStatusLabel } from '../posts/postStatus.ts'

const clientActions: Record<Exclude<JobStatus, 'open'>, readonly ClientJobAction[]> = {
  assigned: ['cancelAndReopen', 'completeAndRate'],
  on_the_way: ['cancelAndReopen', 'completeAndRate'],
  in_progress: ['completeAndRate'],
  completed: [],
  cancelled: [],
}

export function getJobStatusLabel(post: JobLifecyclePost): string {
  return postStatusLabel(post, Date.now())
}

export function getClientJobActions(post: JobLifecyclePost): readonly ClientJobAction[] {
  if (post.status !== 'open') return clientActions[post.status]
  return isOpenPostExpired(post, Date.now()) ? ['cancelPost'] : ['manageOffers', 'cancelPost']
}
