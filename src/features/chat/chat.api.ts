import type { z } from 'zod'
import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { pick } from '../../shared/i18n/i18n'
import { authenticatedRequest, getSession, getSessionRevision } from '../auth/session'
import {
  conversationSchema, conversationsPageSchema, messageSchema, messagesPageSchema,
  readResponseSchema, sendMessageSchema,
  type ChatAccount, type Conversation, type ConversationFilter, type SendMessage,
} from './chat.types'

export function assertChatSession(account: ChatAccount, revision: number) {
  const session = getSession()
  if (getSessionRevision() !== revision || session.status !== 'authenticated' ||
    session.user.id !== account.id || session.user.role !== account.role) {
    throw new DOMException('The chat session changed.', 'AbortError')
  }
}

const useMocks = import.meta.env.DEV && appConfig.useMockApi
const mock = () => import('./chat.mock')

/** Runs a mock chat call with the same session checks as a gateway call. */
async function mockChat<T>(account: ChatAccount, run: (module: Awaited<ReturnType<typeof mock>>) => Promise<T>) {
  const revision = getSessionRevision()
  assertChatSession(account, revision)
  const result = await run(await mock())
  assertChatSession(account, revision)
  return result
}

function invalidChatResponse() {
  return new ApiError('The gateway returned an invalid chat response.', { kind: 'invalid-response' })
}

function checkParticipant(account: ChatAccount, conversation: Conversation) {
  const [owner, other] = account.role === 'client'
    ? [conversation.clientId, conversation.providerId] : [conversation.providerId, conversation.clientId]
  if (owner !== account.id || other !== conversation.counterparty.id || conversation.postId !== conversation.post.id) {
    throw invalidChatResponse()
  }
}

async function requestChat<T>(account: ChatAccount, path: `/${string}`, schema: z.ZodType<T>,
  options?: Parameters<typeof authenticatedRequest>[1]) {
  const revision = getSessionRevision()
  assertChatSession(account, revision)
  const raw = await authenticatedRequest<unknown>(path, options)
  assertChatSession(account, revision)
  const parsed = schema.safeParse(raw)
  if (!parsed.success) throw invalidChatResponse()
  return parsed.data
}

export async function listConversations(account: ChatAccount, params: ConversationFilter, signal: AbortSignal) {
  if (useMocks) return mockChat(account, m => m.mockListConversations(account, params, signal))
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.page !== undefined) query.set('page', String(params.page))
  if (params.limit !== undefined) query.set('limit', String(params.limit))
  const result = await requestChat(account, `/conversations?${query}`, conversationsPageSchema, { signal })
  if (result.page !== (params.page ?? 1) || result.limit !== (params.limit ?? 20) ||
    result.data.length > result.limit || result.data.some(item => params.status && item.status !== params.status)) {
    throw invalidChatResponse()
  }
  for (const conversation of result.data) checkParticipant(account, conversation)
  return result
}

export async function getConversation(account: ChatAccount, conversationId: string, signal: AbortSignal) {
  if (useMocks) return mockChat(account, m => m.mockGetConversation(account, conversationId, signal))
  const result = await requestChat(account, `/conversations/${encodeURIComponent(conversationId)}`, conversationSchema, { signal })
  if (result.id !== conversationId) throw invalidChatResponse()
  checkParticipant(account, result)
  return result
}

export async function getConversationByPost(account: ChatAccount, postId: string, signal: AbortSignal) {
  if (useMocks) return mockChat(account, m => m.mockGetConversationByPost(account, postId, signal))
  try {
    const result = await requestChat(account, `/conversations/by-post/${encodeURIComponent(postId)}`, conversationSchema, { signal })
    if (result.postId !== postId) throw invalidChatResponse()
    checkParticipant(account, result)
    return result
  } catch (error) {
    if (chatStatus(error) === 404) return null
    throw error
  }
}

export async function listMessages(account: ChatAccount, conversationId: string, cursor: string | undefined, signal: AbortSignal) {
  if (useMocks) return mockChat(account, m => m.mockListMessages(account, conversationId, cursor, signal))
  const query = new URLSearchParams({ limit: '30' })
  if (cursor) query.set('cursor', cursor)
  const result = await requestChat(account, `/conversations/${encodeURIComponent(conversationId)}/messages?${query}`,
    messagesPageSchema, { signal })
  if (result.data.length > 30 || result.data.some(message => message.conversationId !== conversationId) ||
    (cursor && result.nextCursor === cursor)) throw invalidChatResponse()
  return result
}

export async function sendChatMessage(account: ChatAccount, conversationId: string, input: SendMessage) {
  if (useMocks) return mockChat(account, m => m.mockSendMessage(account, conversationId, sendMessageSchema.parse(input)))
  const result = await requestChat(account, `/conversations/${encodeURIComponent(conversationId)}/messages`, messageSchema, {
    method: 'POST', json: sendMessageSchema.parse(input),
  })
  if (result.conversationId !== conversationId || result.senderId !== account.id ||
    result.clientMessageId !== input.clientMessageId) throw invalidChatResponse()
  return result
}

export async function markConversationRead(account: ChatAccount, conversationId: string) {
  if (useMocks) return mockChat(account, m => m.mockMarkRead(account, conversationId))
  const result = await requestChat(account, `/conversations/${encodeURIComponent(conversationId)}/read`,
    readResponseSchema, { method: 'PATCH' })
  if (result.conversationId !== conversationId) throw invalidChatResponse()
  return result
}

export function chatStatus(error: unknown) {
  return error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
}

export function describeChatError(error: unknown, fallback: string): string {
  const status = chatStatus(error)
  if (status === 403) {
    const body = error instanceof ApiError && error.details.kind === 'http'
      ? error.details.body as { error?: { message?: unknown } } | undefined : undefined
    const message = body?.error?.message
    return typeof message === 'string' && message.length > 0 && message.length <= 240
      ? message : pick('لا يملك هذا الحساب صلاحية استخدام هذه المحادثة.', 'This account cannot use this conversation.')
  }
  if (status === 404) return pick('هذه المحادثة غير متاحة.', 'This conversation is unavailable.')
  if (status === 409) return pick('هذه المحادثة مغلقة.', 'This conversation is closed.')
  if (status === 429) return pick('طلبات كثيرة. حاول مجددًا بعد قليل.', 'Too many requests. Try again shortly.')
  return fallback
}
