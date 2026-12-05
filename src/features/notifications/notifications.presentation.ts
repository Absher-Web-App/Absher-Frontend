import { pick } from '../../shared/i18n/i18n'
import type { NotificationItem, NotificationsAccount } from './notifications.types'

export const bellIconPath = 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4'

export function notificationPresentation(type: string) {
  switch (type) {
    case 'offer.created':
    case 'offer.accepted':
      return { label: pick('عرض', 'Offer'), iconPath: 'M3 4h7l11 11-6 6L4 10V4m3 3h.01' }
    case 'provider.departed':
    case 'job.completed':
      return { label: pick('تحديث المهمة', 'Job update'), iconPath: 'M4 8h16v12H4zM9 8V5h6v3m-11 5h16' }
    case 'post.cancelled':
      return { label: pick('طلب ملغى', 'Cancelled request'), iconPath: 'M6 4h12v16H6zM9 9l6 6m0-6-6 6' }
    case 'provider.verification_updated':
      return { label: pick('التوثيق', 'Verification'), iconPath: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3m-3 9 2 2 4-4' }
    case 'chat.message_received':
      return { label: pick('رسالة', 'Message'), iconPath: 'M4 5h16v11H9l-5 4zm4 5h8' }
    default:
      return { label: pick('إشعار', 'Notification'), iconPath: bellIconPath }
  }
}

export function notificationDestination(role: NotificationsAccount['role'], { type, postId }: NotificationItem): string {
  if (role === 'client') {
    if (postId && (type === 'offer.created' || type === 'provider.departed' || type === 'chat.message_received')) {
      return `/client/posts/${encodeURIComponent(postId)}`
    }
    return '/client/posts'
  }

  switch (type) {
    // The chat lives on the job page.
    case 'chat.message_received':
    case 'offer.accepted':
      return postId ? `/provider/jobs/${encodeURIComponent(postId)}` : '/provider/jobs'
    case 'post.cancelled':
      return '/provider/offers'
    case 'job.completed':
      return '/provider/earnings'
    case 'provider.verification_updated':
      return '/provider/profile'
    default:
      return '/provider/jobs'
  }
}
