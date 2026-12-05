import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { domHarness } from '../../test/domHarness.mjs'

const ids = {
  client: '11111111-1111-4111-8111-111111111111',
  provider: '22222222-2222-4222-8222-222222222222',
  conversation: '55555555-5555-4555-8555-555555555555',
  offer: '44444444-4444-4444-8444-444444444444',
  post: '66666666-6666-4666-8666-666666666666',
  draft: '77777777-7777-4777-8777-777777777777',
  message: '88888888-8888-4888-8888-888888888888',
  older: '99999999-9999-4999-8999-999999999999',
}
const date = '2026-12-03T11:30:12.456Z'
const later = '2026-12-03T11:33:12.456Z'
const owner = { id: ids.client, role: 'client' }
const credentials = { email: 'client@example.test', password: 'test-password' }

function tokenFor(id, role) {
  const claims = { sub: id, role, exp: Math.floor(Date.now() / 1000) + 3600 }
  return `head.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`
}

function conversation(changes = {}) {
  return {
    id: ids.conversation, clientId: ids.client, providerId: ids.provider, offerId: ids.offer, postId: ids.post,
    status: 'active', closedReason: null, closedAt: null,
    counterparty: { id: ids.provider, fullName: 'Omar Provider', avatarUrl: null, email: 'private@example.test' },
    post: { id: ids.post, status: 'assigned', categoryNameAr: 'غسيل', categoryNameEn: 'Car Wash' },
    createdAt: date, lastActivityAt: date, lastMessagePreview: null, unreadCount: 0,
    clientLastReadAt: null, providerLastReadAt: null, ...changes,
  }
}

function message(changes = {}) {
  return { id: ids.message, conversationId: ids.conversation, senderId: ids.provider, body: 'On my way',
    clientMessageId: null, createdAt: date, ...changes }
}

function messagePage(data, nextCursor = null) {
  return { data, nextCursor, hasMore: Boolean(nextCursor) }
}

async function setup(t, gateway) {
  const h = await domHarness(t, { mock: false })
  const token = tokenFor(ids.client, 'client')
  globalThis.fetch = async request => {
    const url = new URL(request.url)
    if (url.pathname === '/v1/auth/login') return Response.json({ accessToken: token })
    if (url.pathname === '/v1/auth/logout') return new Response(null, { status: 204 })
    assert.equal(request.headers.get('authorization'), 'Bearer ' + token)
    return gateway(request, url)
  }
  await h.session.signIn(credentials)
  return h
}

test('chat adapters validate IDs and participants, strip private fields and send only whitelisted inputs', async t => {
  const requests = []
  let current = conversation()
  let currentMessage = message()
  const h = await setup(t, async (request, url) => {
    requests.push([url.pathname, Object.fromEntries(url.searchParams), request.method])
    if (request.method === 'PATCH') {
      assert.equal(request.body, null)
      return Response.json({ conversationId: ids.conversation, readAt: later })
    }
    if (request.method === 'POST') {
      const body = await request.json()
      assert.deepEqual(body, { body: 'Thanks', clientMessageId: ids.draft })
      return Response.json(message({ senderId: ids.client, ...body }))
    }
    if (url.pathname.endsWith('/messages')) return Response.json(messagePage([currentMessage]))
    if (url.pathname === '/v1/conversations') return Response.json({ data: [current], page: 2, limit: 5, total: 6 })
    return Response.json(current)
  })
  const api = await h.load('features/chat/chat.api.ts')
  const signal = new AbortController().signal
  const result = await api.listConversations(owner, { status: 'active', page: 2, limit: 5, pageSize: 9 }, signal)
  assert.deepEqual(Object.keys(result.data[0].counterparty), ['id', 'fullName', 'avatarUrl'])
  assert.deepEqual(requests.at(-1), ['/v1/conversations', { status: 'active', page: '2', limit: '5' }, 'GET'])
  const history = await api.listMessages(owner, ids.conversation, 'older+token', signal)
  assert.equal(history.data[0].clientMessageId, null)
  assert.deepEqual(requests.at(-1)[1], { limit: '30', cursor: 'older+token' })
  await api.sendChatMessage(owner, ids.conversation, { body: ' Thanks ', clientMessageId: ids.draft, private: true })
  await api.markConversationRead(owner, ids.conversation)
  current = conversation({ clientId: ids.older })
  await assert.rejects(api.getConversation(owner, ids.conversation, signal), /invalid chat response/)
  currentMessage = message({ createdAt: 'not a timestamp' })
  await assert.rejects(api.listMessages(owner, ids.conversation, undefined, signal), /invalid chat response/)
  const attempts = requests.length
  await assert.rejects(api.sendChatMessage(owner, ids.conversation, { body: 'bad\0text', clientMessageId: ids.draft }))
  assert.equal(requests.length, attempts)
})

test('the thread keeps one message across optimistic send, socket echo and REST response, and loads older history', async t => {
  let sendResponse
  let draftPayload
  let pendingMessage
  const h = await setup(t, async (request, url) => {
    if (request.method === 'POST') {
      draftPayload = await request.json()
      return new Promise(resolve => { sendResponse = resolve })
    }
    if (url.pathname === '/v1/conversations') return Response.json({ data: [conversation()], page: 1, limit: 50, total: 1 })
    if (url.pathname.endsWith('/messages')) {
      return Response.json(url.searchParams.has('cursor') ?
        messagePage([message({ id: ids.older, body: 'Earlier message', createdAt: '2026-12-03T11:20:00.000Z' })])
        : messagePage(pendingMessage ? [pendingMessage] : [], 'older-cursor'))
    }
    if (url.pathname.endsWith('/read')) return Response.json({ conversationId: ids.conversation, readAt: later })
    return Response.json(conversation())
  })
  const { PostChat } = await h.load('features/chat/components/ChatLinks.tsx')
  const { chatEventHandlers } = await h.load('features/chat/chat.realtime.ts')
  const handlers = chatEventHandlers(h.client, owner, () => {})
  // The chat is part of the request page once an offer is accepted.
  await h.render(() => createElement(MemoryRouter, { initialEntries: ['/client/posts/' + ids.post] },
    createElement(Routes, null, createElement(Route, {
      path: '/client/posts/:postId', element: createElement(PostChat, { postId: ids.post }),
    }))))
  await h.waitFor(() => h.find('textarea'))
  await h.fill('textarea', 'Testing deduplication')
  await h.submit('.chat-composer')
  await h.waitFor(() => sendResponse && h.find('.chat-timeline li')?.textContent.includes('جارٍ الإرسال…'))
  pendingMessage = message({ senderId: ids.client, createdAt: later, ...draftPayload })
  await h.act(async () => {
    handlers['chat:message:new'](pendingMessage)
    handlers['chat:message:new'](pendingMessage)
    sendResponse(Response.json(pendingMessage, { status: 201 }))
  })
  await h.waitFor(() => h.find('.chat-timeline li')?.textContent.includes('أُرسلت'))
  assert.equal(h.container.querySelectorAll('.chat-timeline li').length, 1)
  await h.act(async () => handlers['chat:conversation:read']({
    conversationId: ids.conversation, readerId: ids.provider, readAt: later,
  }))
  await h.waitFor(() => h.find('.chat-timeline li')?.textContent.includes('تمت القراءة'))
  const older = [...h.container.querySelectorAll('button')].find(button => button.textContent === 'تحميل الرسائل الأقدم')
  await h.act(async () => older.click())
  await h.waitFor(() => h.container.querySelectorAll('.chat-timeline li').length === 2)
  assert.match(h.find('.chat-timeline li').textContent, /Earlier message/)
})

test('auto-read waits for visibility, and closing a conversation preserves history but removes the composer', async t => {
  let reads = 0
  let isHidden = true
  let closed = false
  const summary = () => conversation({ unreadCount: reads ? 0 : 1, clientLastReadAt: reads ? later : null,
    ...(closed ? { status: 'closed', closedReason: 'cancelled', closedAt: later } : {}) })
  const h = await setup(t, async (request, url) => {
    if (request.method === 'PATCH') {
      reads++
      return Response.json({ conversationId: ids.conversation, readAt: later })
    }
    if (url.pathname === '/v1/conversations') return Response.json({ data: [summary()], page: 1, limit: 50, total: 1 })
    if (url.pathname.endsWith('/messages')) return Response.json(messagePage([message()]))
    return Response.json(summary())
  })
  Object.defineProperty(h.dom.window.document, 'visibilityState', { get: () => isHidden ? 'hidden' : 'visible' })
  const { ChatThread } = await h.load('features/chat/components/ChatThread.tsx')
  const { useConversation } = await h.load('features/chat/chat.queries.ts')
  const { chatEventHandlers } = await h.load('features/chat/chat.realtime.ts')
  function Thread() {
    const query = useConversation(owner, ids.conversation)
    return query.data && createElement(ChatThread, { account: owner, conversation: query.data })
  }
  await h.render(() => createElement(MemoryRouter, null, createElement(Thread)))
  await h.waitFor(() => h.find('.chat-timeline li'))
  await h.act(async () => { await new Promise(resolve => setTimeout(resolve, 550)) })
  assert.equal(reads, 0)
  isHidden = false
  await h.act(async () => h.dom.window.document.dispatchEvent(new h.dom.window.Event('visibilitychange')))
  await h.waitFor(() => reads === 1)

  closed = true
  const handlers = chatEventHandlers(h.client, owner, () => {})
  await h.act(async () => handlers['chat:conversation:closed']({
    conversationId: ids.conversation, offerId: ids.offer, postId: ids.post,
    status: 'closed', closedReason: 'cancelled', closedAt: later,
  }))
  await h.waitFor(() => /أُلغيت هذه المهمة/.test(h.container.textContent))
  assert.match(h.find('.chat-timeline').textContent, /On my way/)
  assert.equal(h.find('textarea'), null)
})

test('chat events share the existing socket, catch up on reconnect, and cannot refill a signed-out cache', async t => {
  const h = await setup(t, () => Response.json({}))
  const { subscribeRealtime } = await h.load('features/realtime/realtime.connection.ts')
  const { queryKeys } = await h.load('shared/lib/queryKeys.ts')
  const key = queryKeys.chatMessages(ids.client, ids.conversation)
  const invalidation = t.mock.method(h.client, 'invalidateQueries')
  const handlers = new Map()
  const socket = {
    connected: false,
    on: (event, handler) => handlers.set(event, handler),
    off: (event, handler) => { assert.equal(handlers.get(event), handler); handlers.delete(event) },
    connect() { this.connected = true; handlers.get('connect')?.() },
    disconnect() { this.connected = false; handlers.get('disconnect')?.() },
  }
  const stop = subscribeRealtime(h.client, () => {}, () => {}, () => socket)
  const lateMessage = handlers.get('chat:message:new')
  assert.equal(typeof lateMessage, 'function')
  assert.equal(typeof handlers.get('notification:new'), 'function')
  const catchUps = () => invalidation.mock.calls.filter(call =>
    JSON.stringify(call.arguments[0].queryKey) === JSON.stringify(queryKeys.chatAccount(ids.client))).length
  socket.disconnect()
  socket.connect()
  assert.equal(catchUps(), 2)
  const initial = { pages: [messagePage([])], pageParams: [undefined] }
  h.client.setQueryData(key, initial)
  lateMessage({ malformed: true })
  assert.deepEqual(h.client.getQueryData(key), initial)
  lateMessage(message())
  assert.equal(h.client.getQueryData(key).pages[0].data.length, 1)
  await h.session.signOut()
  assert.equal(h.client.getQueryData(key), undefined)
  assert.equal(handlers.size, 0)
  lateMessage(message({ id: ids.older }))
  assert.equal(h.client.getQueryData(key), undefined)
  stop()
})
