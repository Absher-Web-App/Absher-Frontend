import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/lib/queryKeys'
import { cacheClosure, cacheMessage, cacheReceipt, refreshConversation, refreshConversationLists } from './chat.cache'
import {
  conversationClosedSchema, conversationOpenedSchema, conversationReadSchema, messageSchema, typingSchema,
  type ChatAccount, type Conversation, type Typing,
} from './chat.types'

import { CHAT_CONVERSATION_CLOSED, CHAT_CONVERSATION_OPENED, CHAT_CONVERSATION_READ,
  CHAT_MESSAGE_NEW, CHAT_TYPING } from '../realtime/realtime.events'

type EventHandler = (payload: unknown) => void

export function chatEventHandlers(cache: QueryClient, account: ChatAccount, onTyping: (typing: Typing) => void) {
  const recentMessageIds = new Set<string>()

  function knownConversation(id: string) {
    return cache.getQueryData<Conversation>(queryKeys.chatConversation(account.id, id))
  }

  const handlers: Record<string, EventHandler> = {
    [CHAT_MESSAGE_NEW]: raw => {
      const result = messageSchema.safeParse(raw)
      if (!result.success || recentMessageIds.has(result.data.id)) return
      const message = result.data
      const conversation = knownConversation(message.conversationId)
      if (conversation && message.senderId !== account.id && message.senderId !== conversation.counterparty.id) return
      recentMessageIds.add(message.id)
      if (recentMessageIds.size > 256) {
        const oldest = recentMessageIds.values().next()
        if (!oldest.done) recentMessageIds.delete(oldest.value)
      }
      cacheMessage(cache, account, message)
      if (message.senderId === account.id) {
        cacheReceipt(cache, account, { conversationId: message.conversationId, readerId: account.id, readAt: message.createdAt })
      }
      void refreshConversationLists(cache, account.id)
    },
    [CHAT_CONVERSATION_OPENED]: raw => {
      const result = conversationOpenedSchema.safeParse(raw)
      if (!result.success) return
      const event = result.data
      if ((account.role === 'client' ? event.clientId : event.providerId) !== account.id) return
      void refreshConversation(cache, account.id, event.conversationId, event.postId)
      if (account.role === 'provider') {
        void cache.invalidateQueries({ queryKey: queryKeys.providerActiveJobs(account.id) })
        void cache.invalidateQueries({ queryKey: queryKeys.providerOffers(account.id) })
      } else {
        void cache.invalidateQueries({ queryKey: queryKeys.clientPost(account.id, event.postId) })
        void cache.invalidateQueries({ queryKey: queryKeys.postOffers(account.id, event.postId) })
      }
    },
    [CHAT_CONVERSATION_CLOSED]: raw => {
      const result = conversationClosedSchema.safeParse(raw)
      if (!result.success) return
      cacheClosure(cache, account.id, result.data)
      void refreshConversation(cache, account.id, result.data.conversationId, result.data.postId)
      if (account.role === 'provider') {
        void cache.invalidateQueries({ queryKey: queryKeys.providerActiveJobs(account.id) })
        void cache.invalidateQueries({ queryKey: queryKeys.providerOffers(account.id) })
      } else {
        void cache.invalidateQueries({ queryKey: queryKeys.clientPost(account.id, result.data.postId) })
      }
    },
    [CHAT_CONVERSATION_READ]: raw => {
      const result = conversationReadSchema.safeParse(raw)
      if (result.success) cacheReceipt(cache, account, result.data)
    },
    [CHAT_TYPING]: raw => {
      const result = typingSchema.safeParse(raw)
      if (result.success && knownConversation(result.data.conversationId)?.counterparty.id === result.data.userId) {
        onTyping(result.data)
      }
    },
  }
  return handlers
}
