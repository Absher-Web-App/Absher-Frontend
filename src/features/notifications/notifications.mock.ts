import type { NotificationItem, NotificationsAccount, NotificationsParams } from './notifications.types'

// In-memory inbox for the mock API, so the bell can be seen and tried without a gateway.
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const seed: Record<NotificationsAccount['role'], Omit<NotificationItem, 'id' | 'createdAt' | 'readAt' | 'isRead' | 'postId'>[]> = {
  client: [
    { type: 'offer.created', title: 'New offer received', body: 'You received a new offer of 65 SYP on your Delivery request.', actorName: 'Omar' },
    { type: 'chat.message_received', title: 'New chat message', body: 'Omar sent you a message about your Delivery request.' },
    { type: 'job.completed', title: 'Job completed', body: 'The client marked the job as completed.' },
  ],
  provider: [
    { type: 'offer.accepted', title: 'Offer accepted', body: 'Your offer was accepted.', actorName: 'Sara' },
    { type: 'chat.message_received', title: 'New chat message', body: 'Sara sent you a message about your Delivery request.' },
    { type: 'provider.verification_updated', title: 'Verification updated', body: 'Your provider verification was approved.' },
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
