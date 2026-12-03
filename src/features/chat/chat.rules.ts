import type { ChatAccount, Conversation, Message } from './chat.types'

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

export function messagesPath(role: ChatAccount['role'], conversationId?: string) {
  return `/${role}/messages` + (conversationId ? `/${encodeURIComponent(conversationId)}` : '')
}
