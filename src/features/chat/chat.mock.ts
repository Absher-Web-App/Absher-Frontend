import { ApiError } from '../../shared/api/apiError'
import { mockCategories } from '../../mocks/categories'
import { mockDelay } from '../../mocks/mockDelay'
import { getMockDatabase } from '../../mocks/runtime'
import { getDemoMarketplace, getDemoRevision } from '../../mocks/demoWorld'
import type {
  ChatAccount, Conversation, ConversationFilter, ConversationsPage, Message, MessagesPage, SendMessage,
} from './chat.types'

/*
 * In-memory chat for the mock API. Every job with an accepted offer has one conversation that the
 * client and provider previews share, so a message sent as one role shows up for the other.
 * Memory only, like the rest of the demo world.
 */

type Job = ReturnType<ReturnType<typeof getMockDatabase>['chatJobs']>[number]
type Thread = { id: string; messages: Message[]; clientReadAt: string | null; providerReadAt: string | null; createdAt: string }

const demoClient = { id: 'mock-client', fullName: 'عميل تجريبي', avatarUrl: null }
const pageSize = 30

let revision = -1
const threads = new Map<string, Thread>()

function failure(status: number, message: string): never {
  throw new ApiError(message, { kind: 'http', status, body: undefined, retryAfter: null })
}

function store() {
  if (revision !== getDemoRevision()) {
    threads.clear()
    revision = getDemoRevision()
  }
  return threads
}

function jobsFor(account: ChatAccount): Job[] {
  if (account.role === 'client') return getMockDatabase().chatJobs()
  const profileId = `mock-profile-${account.id}`
  return getDemoMarketplace().chatJobs().filter(job => job.offer.provider.id === profileId)
}

function threadFor(job: Job): Thread {
  const all = store()
  let thread = all.get(job.offer.id)
  if (!thread) {
    const createdAt = job.post.assignedAt ?? new Date().toISOString()
    thread = { id: crypto.randomUUID(), messages: [], clientReadAt: null, providerReadAt: null, createdAt }
    // Seeded jobs open with a greeting from the provider, so the demo has something to read.
    if (!job.offer.provider.id.startsWith('mock-profile-')) {
      thread.messages.push({
        id: crypto.randomUUID(), conversationId: thread.id, senderId: job.offer.provider.id, clientMessageId: null,
        body: 'مرحبًا! استلمت طلبك، وسأبدأ التنفيذ في الموعد المحدد. أخبرني إن كان لديك أي تفاصيل إضافية.',
        createdAt: new Date(Date.parse(createdAt) + 60_000).toISOString(),
      })
    }
    all.set(job.offer.id, thread)
  }
  return thread
}

function toConversation(account: ChatAccount, job: Job): Conversation {
  const thread = threadFor(job)
  const { post, offer } = job
  const closed = post.status === 'completed' || post.status === 'cancelled'
  const category = mockCategories.find(item => item.id === post.category.id)
  const last = thread.messages.at(-1)
  const ownReadAt = account.role === 'client' ? thread.clientReadAt : thread.providerReadAt
  const ownId = account.id
  return {
    id: thread.id,
    offerId: offer.id,
    postId: post.id,
    clientId: account.role === 'client' ? account.id : demoClient.id,
    providerId: account.role === 'provider' ? account.id : offer.provider.id,
    status: closed ? 'closed' : 'active',
    closedReason: closed ? (post.status === 'completed' ? 'completed' : 'cancelled') : null,
    counterparty: account.role === 'client'
      ? { id: offer.provider.id, fullName: offer.provider.displayName, avatarUrl: offer.provider.photoUrl ?? null }
      : demoClient,
    post: { id: post.id, status: post.status, categoryNameAr: category?.nameAr ?? post.category.nameEn, categoryNameEn: post.category.nameEn },
    lastMessagePreview: last?.body ?? null,
    lastActivityAt: last?.createdAt ?? thread.createdAt,
    unreadCount: thread.messages.filter(message => message.senderId !== ownId &&
      (!ownReadAt || Date.parse(message.createdAt) > Date.parse(ownReadAt))).length,
    clientLastReadAt: thread.clientReadAt,
    providerLastReadAt: thread.providerReadAt,
    createdAt: thread.createdAt,
    closedAt: closed ? post.completedAt ?? last?.createdAt ?? thread.createdAt : null,
  }
}

function findJob(account: ChatAccount, conversationId: string) {
  const job = jobsFor(account).find(item => threadFor(item).id === conversationId)
  if (!job) failure(404, 'This conversation is unavailable.')
  return job
}

export async function mockListConversations(account: ChatAccount, params: ConversationFilter, signal: AbortSignal): Promise<ConversationsPage> {
  await mockDelay(signal)
  const page = params.page ?? 1
  const limit = params.limit ?? 20
  const all = jobsFor(account).map(job => toConversation(account, job))
    .filter(item => !params.status || item.status === params.status)
    .sort((a, b) => Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt))
  return { data: all.slice((page - 1) * limit, page * limit), total: all.length, page, limit }
}

export async function mockGetConversation(account: ChatAccount, conversationId: string, signal: AbortSignal) {
  await mockDelay(signal)
  return toConversation(account, findJob(account, conversationId))
}

export async function mockGetConversationByPost(account: ChatAccount, postId: string, signal: AbortSignal) {
  await mockDelay(signal)
  const job = jobsFor(account).find(item => item.post.id === postId)
  return job ? toConversation(account, job) : null
}

export async function mockListMessages(account: ChatAccount, conversationId: string, cursor: string | undefined, signal: AbortSignal): Promise<MessagesPage> {
  await mockDelay(signal)
  const messages = threadFor(findJob(account, conversationId)).messages
  // Pages run newest first, like the gateway; the cursor is the index to continue from.
  const end = cursor ? Number(cursor) : messages.length
  const start = Math.max(0, end - pageSize)
  const hasMore = start > 0
  return { data: messages.slice(start, end).reverse(), nextCursor: hasMore ? String(start) : null, hasMore }
}

export async function mockSendMessage(account: ChatAccount, conversationId: string, input: SendMessage): Promise<Message> {
  await mockDelay()
  const job = findJob(account, conversationId)
  if (toConversation(account, job).status === 'closed') failure(409, 'This conversation is closed.')
  const thread = threadFor(job)
  const senderId = account.id
  const existing = thread.messages.find(message => message.senderId === senderId && message.clientMessageId === input.clientMessageId)
  if (existing) return existing
  const message: Message = {
    id: crypto.randomUUID(), conversationId, senderId, body: input.body.trim(),
    clientMessageId: input.clientMessageId, createdAt: new Date().toISOString(),
  }
  thread.messages.push(message)
  if (account.role === 'client') thread.clientReadAt = message.createdAt
  else thread.providerReadAt = message.createdAt
  return message
}

export async function mockMarkRead(account: ChatAccount, conversationId: string) {
  await mockDelay()
  const thread = threadFor(findJob(account, conversationId))
  const readAt = new Date().toISOString()
  if (account.role === 'client') thread.clientReadAt = readAt
  else thread.providerReadAt = readAt
  return { conversationId, readAt }
}
