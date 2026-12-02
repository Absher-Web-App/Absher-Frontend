import type { PostStatus, TimingType } from '../../api/types'

export const STATUS_LABELS: Record<PostStatus, string> = {
  open: 'مفتوح',
  assigned: 'مُسنَد',
  on_the_way: 'في الطريق',
  in_progress: 'قيد التنفيذ',
  completed: 'مكتمل',
  cancelled: 'ملغى',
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
  asap: 'في أسرع وقت',
  scheduled: 'مجدول',
}