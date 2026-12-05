import type { Lang } from '../../shared/i18n/i18n'
import type { ChatAccount, Conversation, Message } from './chat.types'

/** The post's category in the reader's language, falling back to the other one when it is empty. */
export function categoryName({ post }: Pick<Conversation, 'post'>, lang: Lang) {
  return lang === 'en' ? post.categoryNameEn || post.categoryNameAr : post.categoryNameAr || post.categoryNameEn
}

export function canSendInConversation(conversation: Conversation) {
  return conversation.status === 'active' &&
    ['assigned', 'on_the_way', 'in_progress'].includes(conversation.post.status)
}

export function ownReadAt(conversation: Conversation, role: ChatAccount['role']) {
  return role === 'client' ? conversation.clientLastReadAt : conversation.providerLastReadAt
}

export function timeValue(value: string | null) {
  return value ? Date.parse(value) : Number.NEGATIVE_INFINITY
}

export function sameMessage(a: Message, b: Message) {
  return a.id === b.id || (a.clientMessageId !== null && a.clientMessageId === b.clientMessageId &&
    a.senderId === b.senderId && a.conversationId === b.conversationId)
}

export function compareMessages(a: Message, b: Message) {
  return timeValue(a.createdAt) - timeValue(b.createdAt) || a.id.localeCompare(b.id)
}
