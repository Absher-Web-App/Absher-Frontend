import type { AdminStatus, ModerationItemResponse } from '../../api/types'

export const TYPE_LABELS: Record<ModerationItemResponse['type'], string> = {
  admin_note: 'ملاحظة خاصة',
  cancellation: 'إلغاء',
}

export const ADMIN_STATUS_LABELS: Record<AdminStatus, string> = {
  unread: 'غير مقروء',
  reviewed: 'تمت المراجعة',
  action_taken: 'تم اتخاذ إجراء',
}

export const ADMIN_STATUS_COLORS: Record<AdminStatus, 'warning' | 'success' | 'primary'> = {
  unread: 'warning',
  reviewed: 'success',
  action_taken: 'primary',
}

export const CANCEL_STATUS_LABELS: Record<NonNullable<ModerationItemResponse['postStatusAtCancel']>, string> = {
  assigned: 'مُسنَد',
  on_the_way: 'في الطريق',
}
