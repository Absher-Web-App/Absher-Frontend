import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/lib/queryKeys'
import { compareMessages, ownReadAt, sameMessage, timeValue } from './chat.rules'
import { isChatVisible } from './chat.view'
import type {
  ChatAccount, Conversation, ConversationFilter, ConversationsPage, Message, MessagesPage, ReadReceipt,
} from './chat.types'

export type MessageHistory = InfiniteData<MessagesPage, string | undefined>

function editConversation(cache: QueryClient, accountId: string, id: string, update: (current: Conversation) => Conversation) {
  const apply = (entry: Conversation | null | undefined) => entry?.id === id ? update(entry) : entry
  cache.setQueryData<Conversation>(queryKeys.chatConversation(accountId, id), entry => entry?.id === id ? update(entry) : entry)
  cache.setQueriesData<Conversation | null>({ queryKey: queryKeys.chatByPostRoot(accountId) }, apply)
  const lists = cache.getQueriesData<ConversationsPage>({ queryKey: queryKeys.chatConversationsRoot(accountId) })
  for (const [key, page] of lists) {
    if (!page?.data.some(entry => entry.id === id)) continue
    const status = (key[3] as ConversationFilter | undefined)?.status
    const data = page.data.map(entry => entry.id === id ? update(entry) : entry)
      .filter(entry => !status || entry.status === status)
      .sort((a, b) => timeValue(b.lastActivityAt) - timeValue(a.lastActivityAt) || b.id.localeCompare(a.id))
    cache.setQueryData<ConversationsPage>(key, { ...page, data, total: Math.max(0, page.total - (page.data.length - data.length)) })
  }
}

export function refreshConversationLists(cache: QueryClient, accountId: string) {
  return cache.invalidateQueries({ queryKey: queryKeys.chatConversationsRoot(accountId) })
}

export function cacheMessage(cache: QueryClient, account: ChatAccount, message: Message) {
  const { conversationId } = message
  const queryKey = queryKeys.chatMessages(account.id, conversationId)
  const history = cache.getQueryData<MessageHistory>(queryKey)
  if (history?.pages.some(page => page.data.some(item => sameMessage(item, message)))) return

  const fetching = cache.getQueryState(queryKey)?.fetchStatus === 'fetching'
  if (fetching) void cache.cancelQueries({ queryKey, exact: true })
  cache.setQueryData<MessageHistory>(queryKey, current => {
    if (!current?.pages.length) return current
    const [latest, ...older] = current.pages
    return { ...current, pages: [{ ...latest, data: [message, ...latest.data].sort((a, b) => compareMessages(b, a)) }, ...older] }
  })
  if (fetching) void cache.invalidateQueries({ queryKey, exact: true })

  editConversation(cache, account.id, conversationId, conversation => {
    if (message.senderId !== account.id && message.senderId !== conversation.counterparty.id) return conversation
    const isLatest = timeValue(message.createdAt) >= timeValue(conversation.lastActivityAt)
    const isUnread = message.senderId !== account.id && !isChatVisible(conversationId) &&
      timeValue(message.createdAt) > timeValue(conversation.lastActivityAt) &&
      timeValue(message.createdAt) > timeValue(ownReadAt(conversation, account.role))
    return {
      ...conversation,
      lastActivityAt: isLatest ? message.createdAt : conversation.lastActivityAt,
      lastMessagePreview: isLatest ? message.body.slice(0, 160) : conversation.lastMessagePreview,
      unreadCount: conversation.unreadCount + Number(isUnread),
    }
  })
}

export function cacheReceipt(cache: QueryClient, account: ChatAccount, { conversationId, readerId, readAt }: ReadReceipt) {
  editConversation(cache, account.id, conversationId, conversation => {
    const key = readerId === conversation.clientId ? 'clientLastReadAt'
      : readerId === conversation.providerId ? 'providerLastReadAt' : undefined
    if (!key || timeValue(readAt) < timeValue(conversation[key])) return conversation
    return {
      ...conversation,
      [key]: readAt,
      unreadCount: readerId === account.id && timeValue(conversation.lastActivityAt) <= timeValue(readAt)
        ? 0 : conversation.unreadCount,
    }
  })
}

export function cacheClosure(cache: QueryClient, accountId: string, closure: Pick<Conversation, 'closedAt' | 'closedReason'> & {
  conversationId: string; offerId: string; postId: string
}) {
  editConversation(cache, accountId, closure.conversationId, current => {
    if (current.offerId !== closure.offerId || current.postId !== closure.postId) return current
    return { ...current, status: 'closed', closedAt: closure.closedAt, closedReason: closure.closedReason }
  })
}

export function refreshConversation(cache: QueryClient, accountId: string, conversationId: string, postId: string) {
  void cache.invalidateQueries({ queryKey: queryKeys.chatConversation(accountId, conversationId), exact: true })
  void cache.invalidateQueries({ queryKey: queryKeys.chatByPost(accountId, postId), exact: true })
  return refreshConversationLists(cache, accountId)
}
