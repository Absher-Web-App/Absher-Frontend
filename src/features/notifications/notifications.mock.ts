import type { NotificationItem, NotificationsAccount, NotificationsParams } from './notifications.types'

// In-memory inbox for the mock API, so the bell can be seen and tried without a gateway.
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const seed: Record<NotificationsAccount['role'], Omit<NotificationItem, 'id' | 'createdAt' | 'readAt' | 'isRead' | 'postId'>[]> = {
  client: [
    { type: 'offer.created', title: 'عرض جديد على طلبك', body: 'قدّم مزوّد خدمة عرض سعر على طلب نقل السيارة.' },
    { type: 'chat.message_received', title: 'رسالة جديدة', body: 'أرسل لك مزوّد الخدمة رسالة بخصوص طلبك.' },
    { type: 'job.completed', title: 'اكتملت المهمة', body: 'أكّد المزوّد إنهاء العمل، يمكنك الآن تقييمه.' },
  ],
  provider: [
    { type: 'offer.accepted', title: 'تم قبول عرضك', body: 'وافق العميل على عرض السعر الذي قدّمته.' },
    { type: 'chat.message_received', title: 'رسالة جديدة', body: 'أرسل لك العميل رسالة بخصوص المهمة.' },
    { type: 'provider.verification_updated', title: 'تحديث التوثيق', body: 'تمت مراجعة وثيقة التحقق الخاصة بك.' },
  ],
}

const inboxes = new Map<string, NotificationItem[]>()

function inbox(account: NotificationsAccount) {
  let items = inboxes.get(account.id)
  if (!items) {
    items = seed[account.role].map((item, index) => ({
      ...item,
      id: `00000000-0000-4000-8000-00000000000${index + 1}`,
      postId: null,
      isRead: index === 2,
      readAt: index === 2 ? minutesAgo(30) : null,
      createdAt: minutesAgo(5 + index * 45),
    }))
    inboxes.set(account.id, items)
  }
  return items
}

export function mockListNotifications(account: NotificationsAccount, { unreadOnly, page, limit }: NotificationsParams) {
  const all = inbox(account)
  const filtered = unreadOnly ? all.filter(item => !item.isRead) : all
  return {
    data: filtered.slice((page - 1) * limit, page * limit),
    unreadCount: all.filter(item => !item.isRead).length,
    total: filtered.length,
    page,
    limit,
  }
}

export function mockMarkRead(account: NotificationsAccount, id: string) {
  const item = inbox(account).find(entry => entry.id === id)
  if (!item) throw new Error('Notification not found.')
  if (!item.isRead) Object.assign(item, { isRead: true, readAt: new Date().toISOString() })
  return { ...item }
}

export function mockMarkAllRead(account: NotificationsAccount) {
  let updatedCount = 0
  for (const item of inbox(account)) {
    if (!item.isRead) {
      Object.assign(item, { isRead: true, readAt: new Date().toISOString() })
      updatedCount++
    }
  }
  return { updatedCount }
}
