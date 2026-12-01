import type { PostStatus, TimingType } from '../../api/types'

export const STATUS_LABELS: Record<PostStatus, string> = {
  open: 'Open',
  assigned: 'Assigned',
  on_the_way: 'On the way',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const STATUS_COLORS: Record<PostStatus, 'default' | 'info' | 'warning' | 'primary' | 'success' | 'error'> = {
  open: 'info',
  assigned: 'primary',
  on_the_way: 'warning',
  in_progress: 'primary',
  completed: 'success',
  cancelled: 'error',
}

export const TIMING_LABELS: Record<TimingType, string> = {
  asap: 'ASAP',
  scheduled: 'Scheduled',
}