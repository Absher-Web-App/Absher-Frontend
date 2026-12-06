import type { AdminStatus, ModerationItemResponse } from '../../api/types'

// The label records hold translation keys: resolve them with t(...) where they are rendered.

export const TYPE_LABELS: Record<ModerationItemResponse['type'], string> = {
  admin_note: 'moderation.type.admin_note',
  cancellation: 'moderation.type.cancellation',
}

export const ADMIN_STATUS_LABELS: Record<AdminStatus, string> = {
  unread: 'moderation.adminStatus.unread',
  reviewed: 'moderation.adminStatus.reviewed',
  action_taken: 'moderation.adminStatus.action_taken',
}

export const ADMIN_STATUS_COLORS: Record<AdminStatus, 'warning' | 'success' | 'primary'> = {
  unread: 'warning',
  reviewed: 'success',
  action_taken: 'primary',
}

export const CANCEL_STATUS_LABELS: Record<NonNullable<ModerationItemResponse['postStatusAtCancel']>, string> = {
  assigned: 'moderation.cancelStatus.assigned',
  on_the_way: 'moderation.cancelStatus.on_the_way',
}
