import { infiniteQueryOptions, keepPreviousData, queryOptions, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { appConfig } from '../../app/config'
import { useSession } from '../../app/providers/session'
import { queryKeys } from '../../shared/lib/queryKeys'
import { getSessionRevision } from '../auth/session'
import { useRealtime } from '../realtime/useRealtime'
import {
  assertChatSession, chatStatus, getConversation, getConversationByPost, listConversations,
  listMessages, markConversationRead, sendChatMessage,
} from './chat.api'
import { cacheMessage, cacheReceipt, refreshConversation, refreshConversationLists, type MessageHistory } from './chat.cache'
import { isChatVisible } from './chat.view'
import type { ChatAccount, Conversation, ConversationFilter, SendMessage } from './chat.types'

export type OutgoingMessage = SendMessage & { state: 'sending' | 'failed'; error?: unknown; createdAt: string }

export const conversationsPageSize = 50

export function useChatAccount(): ChatAccount | undefined {
  const session = useSession()
  if (appConfig.useMockApi || session.status !== 'authenticated' || session.user.role === 'admin') return undefined
  return { id: session.user.id, role: session.user.role }
}

function chatPollInterval(isConnected: boolean) {
  return isConnected ? false : 30_000
}

export function conversationsOptions(account: ChatAccount, params: ConversationFilter, isConnected: boolean) {
  return queryOptions({
    queryKey: queryKeys.chatConversations(account.id, params),
    queryFn: ({ signal }) => listConversations(account, params, signal),
    staleTime: 10_000,
    refetchInterval: chatPollInterval(isConnected),
    placeholderData: keepPreviousData,
  })
}

export function useConversations(account: ChatAccount, params: ConversationFilter) {
  const { isConnected } = useRealtime()
  return useQuery(conversationsOptions(account, params, isConnected))
}

export function useConversationByPost(account: ChatAccount, postId: string) {
  const { isConnected } = useRealtime()
  return useQuery({
    queryKey: queryKeys.chatByPost(account.id, postId),
    queryFn: ({ signal }) => getConversationByPost(account, postId, signal),
    staleTime: 10_000,
    refetchInterval: chatPollInterval(isConnected),
  })
}

export function useConversation(account: ChatAccount, conversationId: string) {
  const { isConnected } = useRealtime()
  return useQuery({
    queryKey: queryKeys.chatConversation(account.id, conversationId),
    queryFn: ({ signal }) => getConversation(account, conversationId, signal),
    staleTime: 10_000,
    refetchInterval: chatPollInterval(isConnected),
  })
}

export function messagesOptions(account: ChatAccount, conversationId: string, isConnected: boolean) {
  return infiniteQueryOptions({
    queryKey: queryKeys.chatMessages(account.id, conversationId),
    queryFn: ({ signal, pageParam }) => listMessages(account, conversationId, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage, _pages, _lastParam, pageParams) => {
      const next = lastPage.nextCursor
      return next && !pageParams.includes(next) ? next : undefined
    },
    staleTime: 10_000,
    refetchInterval: chatPollInterval(isConnected),
  })
}

export function useMessages(account: ChatAccount, conversationId: string) {
  const { isConnected } = useRealtime()
  return useInfiniteQuery(messagesOptions(account, conversationId, isConnected))
}

export function useChatOutbox(accountId: string, conversationId: string) {
  return useQuery({
    queryKey: queryKeys.chatOutbox(accountId, conversationId),
    queryFn: (): OutgoingMessage[] => [],
    initialData: [],
    enabled: false,
    staleTime: 'static',
  }).data
}

export function useSendMessage(account: ChatAccount, conversation: Conversation) {
  const cache = useQueryClient()
  const revision = getSessionRevision()
  const id = conversation.id
  const outboxKey = queryKeys.chatOutbox(account.id, id)
  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: SendMessage) => {
      assertChatSession(account, revision)
      const prior = cache.getQueryData<OutgoingMessage[]>(outboxKey) ?? []
      const existing = prior.find(item => item.clientMessageId === input.clientMessageId)
      if (existing?.state === 'sending') return
      const createdAt = existing?.createdAt ?? new Date().toISOString()
      function updateOutbox(replace?: OutgoingMessage) {
        cache.setQueryData<OutgoingMessage[]>(outboxKey, current => {
          const rest = (current ?? []).filter(item => item.clientMessageId !== input.clientMessageId)
          return replace ? [...rest, replace] : rest
        })
      }
      updateOutbox({ ...input, createdAt, state: 'sending' })
      try {
        const message = await sendChatMessage(account, id, input)
        assertChatSession(account, revision)
        cacheMessage(cache, account, message)
        cacheReceipt(cache, account, { conversationId: id, readerId: account.id, readAt: message.createdAt })
        updateOutbox()
        void refreshConversationLists(cache, account.id)
      } catch (error) {
        assertChatSession(account, revision)
        const history = cache.getQueryData<MessageHistory>(queryKeys.chatMessages(account.id, id))
        const delivered = history?.pages.some(page => page.data.some(message =>
          message.senderId === account.id && message.clientMessageId === input.clientMessageId))
        if (delivered) {
          updateOutbox()
          return
        }
        updateOutbox({ ...input, createdAt, state: 'failed', error })
        if (chatStatus(error) === 409) void refreshConversation(cache, account.id, id, conversation.postId)
        throw error
      }
    },
  })
}

export function useMarkConversationRead(account: ChatAccount, conversation: Conversation) {
  const cache = useQueryClient()
  const revision = getSessionRevision()
  const conversationId = conversation.id
  return useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      assertChatSession(account, revision)
      if (!isChatVisible(conversationId)) return
      const result = await markConversationRead(account, conversationId)
      assertChatSession(account, revision)
      cacheReceipt(cache, account, { ...result, readerId: account.id })
      void refreshConversationLists(cache, account.id)
    },
  })
}
