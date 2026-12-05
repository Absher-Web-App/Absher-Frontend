import { z } from 'zod'
import { pick } from '../../shared/i18n/i18n'

const id = z.uuid()
const timestamp = z.iso.datetime({ offset: true })
const count = z.number().int().nonnegative()
const status = z.enum(['active', 'closed'])
const closedReason = z.enum(['completed', 'cancelled'])
const postStatus = z.enum(['open', 'assigned', 'on_the_way', 'in_progress', 'completed', 'cancelled'])

const participantSchema = z.object({
  id,
  fullName: z.string(),
  avatarUrl: z.string().nullable(),
})

export const conversationSchema = z.object({
  id,
  offerId: id,
  postId: id,
  clientId: id,
  providerId: id,
  status,
  closedReason: closedReason.nullable(),
  counterparty: participantSchema,
  post: z.object({ id, status: postStatus, categoryNameAr: z.string(), categoryNameEn: z.string() }),
  lastMessagePreview: z.string().nullable(),
  lastActivityAt: timestamp,
  unreadCount: count,
  clientLastReadAt: timestamp.nullable(),
  providerLastReadAt: timestamp.nullable(),
  createdAt: timestamp,
  closedAt: timestamp.nullable(),
})

export const conversationsPageSchema = z.object({
  data: z.array(conversationSchema),
  total: count,
  page: z.number().int().positive(),
  limit: z.number().int().min(1).max(50),
})

export const messageSchema = z.object({
  id,
  conversationId: id,
  senderId: id,
  body: z.string(),
  clientMessageId: id.nullable(),
  createdAt: timestamp,
})

export const messagesPageSchema = z.object({
  data: z.array(messageSchema),
  nextCursor: z.string().min(1).max(200).nullable(),
  hasMore: z.boolean(),
}).refine(page => page.hasMore === Boolean(page.nextCursor))

export const readResponseSchema = z.object({ conversationId: id, readAt: timestamp })

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, { error: () => pick('اكتب رسالة.', 'Write a message.') })
    .refine(body => Array.from(body).length <= 2000, { error: () => pick('يمكن أن تحتوي الرسالة على 2000 حرف كحد أقصى.', 'A message can be at most 2,000 characters.') })
    .refine(body => !body.includes('\0'), { error: () => pick('أزل الأحرف غير الصالحة من الرسالة.', 'Remove the invalid characters from the message.') }),
  clientMessageId: id,
})

export const conversationOpenedSchema = z.object({
  conversationId: id, offerId: id, postId: id, clientId: id, providerId: id,
  status: z.literal('active'), createdAt: timestamp,
})

export const conversationClosedSchema = z.object({
  conversationId: id, offerId: id, postId: id,
  status: z.literal('closed'), closedReason, closedAt: timestamp,
})

export const conversationReadSchema = readResponseSchema.extend({ readerId: id })
export const typingSchema = z.object({ conversationId: id, userId: id, isTyping: z.boolean() })

export type ChatAccount = { id: string; role: 'client' | 'provider' }
export type Conversation = z.infer<typeof conversationSchema>
export type ConversationsPage = z.infer<typeof conversationsPageSchema>
export type Message = z.infer<typeof messageSchema>
export type MessagesPage = z.infer<typeof messagesPageSchema>
export type ReadReceipt = z.infer<typeof conversationReadSchema>
export type SendMessage = z.infer<typeof sendMessageSchema>
export type Typing = z.infer<typeof typingSchema>
export type ConversationFilter = { status?: Conversation['status']; page?: number; limit?: number }
