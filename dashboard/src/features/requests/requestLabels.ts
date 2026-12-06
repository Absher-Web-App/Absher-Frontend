import type { PostStatus, TimingType } from '../../api/types'

/** Translation keys, resolve with t(STATUS_LABELS[status]). */
export const STATUS_LABELS: Record<PostStatus, string> = {
  open: 'postStatus.open',
  assigned: 'postStatus.assigned',
  on_the_way: 'postStatus.on_the_way',
  in_progress: 'postStatus.in_progress',
  completed: 'postStatus.completed',
  cancelled: 'postStatus.cancelled',
}

export const STATUS_COLORS: Record<PostStatus, 'default' | 'info' | 'warning' | 'primary' | 'success' | 'error'> = {
  open: 'info',
  assigned: 'primary',
  on_the_way: 'warning',
  in_progress: 'primary',
  completed: 'success',
  cancelled: 'error',
}

/** Translation keys, resolve with t(TIMING_LABELS[type]). */
export const TIMING_LABELS: Record<TimingType, string> = {
  asap: 'timing.asap',
  scheduled: 'timing.scheduled',
}