import { z } from 'zod'

export type NotificationsAccount = {
  id: string
  role: 'client' | 'provider'
}

const dateTime = z.iso.datetime({ offset: true })
const count = z.number().int().nonnegative()

export const NotificationItemSchema = z.object({
  id: z.uuid(),
  type: z.string().min(1),
  title: z.string(),
  body: z.string(),
  // Display name of the user whose action triggered the notification, when the gateway provides it.
  actorName: z.string().trim().min(1).nullish().catch(null),
  postId: z.uuid().nullable(),
  isRead: z.boolean(),
  readAt: dateTime.nullable(),
  createdAt: dateTime,
})

export const NotificationsPageSchema = z.object({
  data: z.array(NotificationItemSchema),
  unreadCount: count,
  total: count,
  page: z.number().int().positive(),
  limit: z.number().int().min(1).max(50),
})

export const MarkAllReadResponseSchema = z.object({ updatedCount: count })

export type NotificationItem = z.infer<typeof NotificationItemSchema>
export type NotificationsPage = z.infer<typeof NotificationsPageSchema>
export type NotificationsParams = { unreadOnly: boolean; page: number; limit: number }
