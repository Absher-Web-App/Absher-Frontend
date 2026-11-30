import type { AdminStatus, ModerationItemResponse } from '../../api/types'

export const TYPE_LABELS: Record<ModerationItemResponse['type'], string> = {
  admin_note: 'Private note',
  cancellation: 'Cancellation',
}

export const ADMIN_STATUS_LABELS: Record<AdminStatus, string> = {
  unread: 'Unread',
  reviewed: 'Reviewed',
  action_taken: 'Action taken',
}

export const ADMIN_STATUS_COLORS: Record<AdminStatus, 'warning' | 'success' | 'primary'> = {
  unread: 'warning',
  reviewed: 'success',
  action_taken: 'primary',
}

export const CANCEL_STATUS_LABELS: Record<NonNullable<ModerationItemResponse['postStatusAtCancel']>, string> = {
  assigned: 'Assigned',
  on_the_way: 'On the way',
}
