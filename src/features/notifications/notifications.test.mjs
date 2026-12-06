import assert from 'node:assert/strict'
import test from 'node:test'
import { QueryObserver } from '@tanstack/react-query'
import { createElement, useState } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { domHarness } from '../../test/domHarness.mjs'

const date = '2026-12-03T11:38:10.123Z'
const postId = '74f505b2-9008-4260-a3c5-5297d7c4ead0'
const credentials = { email: 'account@example.test', password: 'test-password' }

function tokenFor(id, role, tag) {
  const claims = { sub: id, role, exp: Math.floor(Date.now() / 1000) + 3600 }
  return `head.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.${tag}`
}

function notification(number, overrides = {}) {
  return {
    id: 'b7c42d90-2b3d-4f08-9e94-' + String(number).padStart(12, '0'),
    type: 'offer.created',
    title: 'New offer received',
    body: 'A new offer is available on your post.',
    postId,
    isRead: false,
    readAt: null,
    createdAt: date,
    ...overrides,
  }
}

function page(data = [], options = {}) {
  return { data, page: 1, limit: 10, total: data.length, unreadCount: data.filter(item => !item.isRead).length, ...options }
}

test('Arabic notification messages preserve amounts, sender names and verification reasons', async t => {
  const h = await domHarness(t)
  const { notificationContent } = await h.load('features/notifications/notifications.content.ts')
  const arabic = (type, body) => notificationContent(notification(1, { type, body }), 'ar').body
  assert.match(arabic('offer.created', 'You received a new offer of 65 SYP on your Car Wash request.'), /65 ل\.س\..*غسيل السيارة/)
  assert.match(arabic('chat.message_received', 'Sara sent you a message about your Delivery request.'), /Sara.*التوصيل/)
  assert.match(arabic('provider.verification_updated', 'Your provider verification was rejected. Reason: صورة غير واضحة'), /رُفض.*صورة غير واضحة/)
  assert.match(arabic('provider.verification_updated', 'Your provider verification was approved.'), /الموافقة/)
})

test('notifications name the user who acted when the gateway sends actorName', async t => {
  const h = await domHarness(t)
  const { notificationContent } = await h.load('features/notifications/notifications.content.ts')
  const accepted = notification(1, { type: 'offer.accepted', title: 'Offer accepted', body: 'Your offer was accepted.', actorName: 'Sara' })
  assert.equal(notificationContent(accepted, 'en').body, 'Sara accepted your offer.')
  assert.equal(notificationContent(accepted, 'ar').body, 'قبل Sara عرضك.')
  const anonymous = { ...accepted, actorName: null }
  assert.equal(notificationContent(anonymous, 'en').body, 'Your offer was accepted.')
})

async function setup(t) {
  const h = await domHarness(t, { mock: false })
  const { queryKeys } = await h.load('shared/lib/queryKeys.ts')
  return { ...h, queryKeys }
}

test('live notifications validate, prepend and deduplicate across all cached pages', async t => {
  const h = await setup(t)
  const { applyLiveNotification } = await h.load('features/notifications/notifications.realtime.ts')
  const { client, queryKeys } = h
  const key = (page, unreadOnly = false, userId = 'client-a') =>
    queryKeys.notificationsList(userId, { page, unreadOnly, limit: 2 })
  const [first, second, third, incoming, readItem] = [1, 2, 3, 4, 5].map(number => notification(number))
  const allFirst = page([first, second], { total: 3, unreadCount: 3, limit: 2 })
  const allLater = page([third], { page: 2, total: 3, unreadCount: 3, limit: 2 })
  client.setQueryData(key(1), allFirst)
  client.setQueryData(key(2), allLater)
  client.setQueryData(key(1, true), allFirst)
  client.setQueryData(key(1, false, 'client-b'), allFirst)

  assert.equal(applyLiveNotification(client, 'client-a', { ...incoming, type: '' }), null)
  assert.equal(applyLiveNotification(client, 'client-a', { ...incoming, createdAt: 'invalid' }), null)
  assert.deepEqual(applyLiveNotification(client, 'client-a', third), third, 'the ID already exists on page 2')
  assert.equal(client.getQueryData(key(1)), allFirst)
  assert.equal(client.getQueryData(key(2)), allLater)

  const futureType = { ...incoming, type: 'future.notification' }
  assert.deepEqual(applyLiveNotification(client, 'client-a', futureType), futureType)
  const updatedFirst = { ...allFirst, data: [futureType, first], total: 4, unreadCount: 4 }
  assert.deepEqual(client.getQueryData(key(1)), updatedFirst)
  assert.deepEqual(client.getQueryData(key(1, true)), updatedFirst)
  assert.deepEqual(client.getQueryData(key(2)), { ...allLater, total: 4, unreadCount: 4 })
  assert.equal(client.getQueryData(key(1, false, 'client-b')), allFirst)
  assert.deepEqual(applyLiveNotification(client, 'client-a', futureType), futureType)
  assert.deepEqual(client.getQueryData(key(1)), updatedFirst)
  assert.equal(client.getQueryData(key(2)).unreadCount, 4)

  const read = { ...readItem, isRead: true, readAt: date }
  assert.deepEqual(applyLiveNotification(client, 'client-a', read), read)
  assert.deepEqual(client.getQueryData(key(1)), { ...updatedFirst, data: [read, futureType], total: 5 })
  assert.deepEqual(client.getQueryData(key(1, true)), updatedFirst)
})

class TestSocket {
  listeners = new Map()
  connected = false
  attempts = 0

  constructor(auth) { this.auth = auth }
  on(event, listener) { this.listeners.set(event, listener) }
  off(event, listener) {
    assert.equal(this.listeners.get(event), listener)
    this.listeners.delete(event)
  }
  connect() { this.attempts++ }
  disconnect() {
    this.connected = false
    this.listeners.get('disconnect')?.()
  }
  serverConnect() {
    this.connected = true
    this.listeners.get('connect')?.()
  }
  push(item) { this.listeners.get('notification:new')?.(item) }
}

test('the socket catches up on first connect, reconnect and token rotation, then isolates sessions', async t => {
  const h = await setup(t)
  const { subscribeRealtime } = await h.load('features/realtime/realtime.connection.ts')
  const { authenticatedRequest } = h.session
  const { client, queryKeys } = h
  const invalidation = t.mock.method(client, 'invalidateQueries')
  const sockets = []
  const states = []
  const delivered = []
  const tokenA = tokenFor('client-a', 'client', 'login')
  const rotated = tokenFor('client-a', 'client', 'refresh')
  let loginToken = tokenA
  globalThis.fetch = async request => {
    const { pathname } = new URL(request.url)
    if (pathname === '/v1/auth/login') return Response.json({ accessToken: loginToken })
    if (pathname === '/v1/auth/refresh') return Response.json({ accessToken: rotated })
    if (pathname === '/v1/auth/logout') return new Response(null, { status: 204 })
    assert.equal(pathname, '/v1/notifications')
    return request.headers.get('authorization') === 'Bearer ' + tokenA
      ? new Response(null, { status: 401 })
      : Response.json(page())
  }

  const unsubscribe = subscribeRealtime(client, state => states.push(state), item => delivered.push(item), (namespace, options) => {
    assert.equal(namespace, '/realtime')
    assert.equal(options.path, '/socket.io')
    assert.equal(options.autoConnect, false)
    assert.equal('query' in options, false)
    assert.ok(sockets.every(socket => !socket.connected))
    const socket = new TestSocket(options.auth)
    sockets.push(socket)
    return socket
  })
  t.after(unsubscribe)

  await h.session.signIn(credentials)
  const [socket] = sockets
  assert.deepEqual(socket.auth, { token: tokenA })
  const listA = queryKeys.notificationsList('client-a', { page: 2, unreadOnly: false, limit: 10 })
  client.setQueryData(listA, page([], { page: 2 }))
  const catchUps = () => invalidation.mock.calls.filter(({ arguments: [filters] }) =>
    filters.queryKey === queryKeys.notificationsRoot).length

  const initialKey = queryKeys.notificationsList('client-a', { page: 1, unreadOnly: false, limit: 10 })
  const missed = notification(8)
  let initialSignal
  let loads = 0
  const observer = new QueryObserver(client, {
    queryKey: initialKey,
    queryFn({ signal }) {
      if (++loads === 1) {
        initialSignal = signal
        return new Promise(() => {})
      }
      return Promise.resolve(page([missed]))
    },
  })
  const stopObserving = observer.subscribe(() => {})
  t.after(stopObserving)
  assert.equal(loads, 1)
  socket.serverConnect()
  assert.equal(catchUps(), 1)
  assert.equal(initialSignal.aborted, true)
  assert.equal(loads, 2)
  await h.waitFor(() => client.getQueryData(initialKey)?.data[0]?.id === missed.id)
  stopObserving()
  socket.push(notification(1))
  assert.equal(invalidation.mock.calls.some(({ arguments: [filters] }) =>
    JSON.stringify(filters.queryKey) === JSON.stringify(queryKeys.postOffers('client-a', postId))), true)
  socket.push(notification(1))
  assert.equal(client.getQueryData(listA).unreadCount, 1)
  assert.equal(delivered.length, 1)
  socket.disconnect()
  assert.equal(states.at(-1), false)
  socket.serverConnect()
  assert.equal(catchUps(), 2)

  await authenticatedRequest('/notifications')
  assert.equal(sockets.length, 1)
  assert.equal(socket.attempts, 2)
  assert.deepEqual(socket.auth, { token: rotated })
  assert.equal(states.at(-1), false)
  socket.serverConnect()
  assert.equal(catchUps(), 3)
  assert.equal(states.at(-1), true)

  const lateA = socket.listeners.get('notification:new')
  const signingOut = h.session.signOut()
  assert.equal(client.getQueryData(listA), undefined)
  assert.equal(socket.connected, false)
  assert.equal(socket.listeners.size, 0)
  await signingOut

  // Keep the ID and change the role to check isolation even when the keys match.
  loginToken = tokenFor('client-a', 'provider', 'provider')
  await h.session.signIn(credentials)
  const providerSocket = sockets[1]
  assert.equal(sockets.length, 2)
  providerSocket.serverConnect()
  client.setQueryData(listA, page([], { page: 2 }))
  lateA(notification(2))
  assert.equal(client.getQueryData(listA).unreadCount, 0)
  assert.equal(delivered.length, 1)

  const lateProvider = providerSocket.listeners.get('notification:new')
  loginToken = tokenFor('client-b', 'client', 'other-account')
  await h.session.signIn(credentials)
  assert.equal(client.getQueryData(listA), undefined)
  assert.equal(providerSocket.listeners.size, 0)
  const listB = queryKeys.notificationsList('client-b', { page: 1, unreadOnly: false, limit: 10 })
  client.setQueryData(listB, page())
  lateProvider(notification(3))
  assert.equal(client.getQueryData(listB).unreadCount, 0)
})

test('the mounted client bell adapts polling, receives a message notification and opens its post', async t => {
  const h = await setup(t)
  const { ClientLayout } = await h.load('layouts/ClientLayout.tsx')
  const { RealtimeContext } = await h.load('features/realtime/useRealtime.ts')
  const { applyLiveNotification } = await h.load('features/notifications/notifications.realtime.ts')
  const message = notification(2, { type: 'chat.message_received', title: 'New message', body: 'You have a new message.' })
  const allKey = h.queryKeys.notificationsList('client-a', { page: 1, limit: 10, unreadOnly: false })
  const listeners = new Set()
  const subscribeToNotifications = listener => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  const token = tokenFor('client-a', 'client', 'login')
  let items = []
  let patchCount = 0
  globalThis.fetch = async request => {
    const url = new URL(request.url)
    if (url.pathname === '/v1/auth/login') return Response.json({ accessToken: token })
    assert.equal(request.headers.get('authorization'), 'Bearer ' + token)
    if (request.method === 'PATCH') {
      assert.equal(url.pathname, `/v1/notifications/${message.id}/read`)
      assert.equal(request.body, null)
      patchCount++
      items = [{ ...message, isRead: true, readAt: date }]
      return Response.json(items[0])
    }
    assert.equal(url.pathname, '/v1/notifications')
    assert.equal(request.method, 'GET')
    assert.deepEqual(Object.fromEntries(url.searchParams), { unreadOnly: 'false', page: '1', limit: '10' })
    return Response.json(page(items))
  }
  await h.session.signIn(credentials)

  function Location() {
    return createElement('output', { id: 'location' }, useLocation().pathname)
  }

  function View() {
    const [isConnected, setConnected] = useState(false)
    return createElement(RealtimeContext, { value: { isConnected, subscribeToNotifications } },
      createElement('button', { id: 'toggle', onClick: () => setConnected(value => !value) }, 'Toggle test connection'),
      createElement(MemoryRouter, null, createElement(ClientLayout), createElement(Location)))
  }

  await h.render(View)
  await h.waitFor(() => h.client.getQueryData(allKey))
  const options = () => h.client.getQueryCache().find({ queryKey: allKey }).observers[0].options
  assert.equal(options().refetchInterval, 30_000)
  assert.equal(options().staleTime, 10_000)
  await h.click('#toggle')
  assert.equal(options().refetchInterval, false)
  await h.click('#toggle')
  assert.equal(options().refetchInterval, 30_000)

  await h.act(async () => {
    items = [message]
    for (const listener of listeners) {
      listener(applyLiveNotification(h.client, 'client-a', message))
    }
  })
  const bell = h.find('#client-nav .notifications-bell')
  assert.equal(bell.getAttribute('aria-haspopup'), 'dialog')
  assert.equal(bell.getAttribute('aria-expanded'), 'false')
  await h.waitFor(() => bell.getAttribute('aria-label') === 'الإشعارات (1 غير مقروءة)')
  assert.match(h.find('.notifications-toast [role="status"][aria-live="polite"]').textContent, /رسالة جديدة/)
  assert.equal(h.find('.notifications-count').getAttribute('data-live'), 'true')

  await h.click('.notifications-bell')
  await h.waitFor(() => h.find('.notifications-row'))
  const panel = h.find('[role="dialog"]')
  assert.equal(bell.getAttribute('aria-expanded'), 'true')
  assert.equal(h.dom.window.document.activeElement, panel)
  assert.match(panel.textContent, /رسالة جديدة.*وصلتك رسالة جديدة بخصوص طلبك/s)
  assert.ok(h.find('.notifications-state[aria-label="غير مقروء"]'))
  const { setLang } = await h.load('shared/i18n/i18n.ts')
  await h.act(async () => setLang('en'))
  assert.match(panel.textContent, /New message.*You have a new message/s)
  await h.act(async () => setLang('ar'))
  assert.equal(h.find('.notifications-toast'), null)

  await h.act(async () => panel.dispatchEvent(new h.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
  assert.equal(bell.getAttribute('aria-expanded'), 'false')
  assert.equal(h.dom.window.document.activeElement, bell)

  await h.click('.notifications-bell')
  await h.click('#toggle')
  assert.equal(bell.getAttribute('aria-expanded'), 'false')
  assert.equal(h.dom.window.document.activeElement, bell)

  await h.click('.notifications-bell')
  await h.click('.notifications-row')
  assert.equal(h.find('#location').textContent, `/client/posts/${postId}`)
  assert.equal(bell.getAttribute('aria-expanded'), 'false')
  await h.waitFor(() => h.client.getQueryData(allKey).unreadCount === 0)
  assert.equal(patchCount, 1)
  assert.equal(h.find('.notifications-count'), null)
})

test('the mounted provider bell filters and paginates, retries errors and marks all as read', async t => {
  const h = await setup(t)
  const { ProviderLayout } = await h.load('layouts/ProviderLayout.tsx')
  const { bellIconPath, notificationDestination, notificationPresentation } = await h.load('features/notifications/notifications.presentation.ts')
  const future = notification(1, { type: 'future.update', title: 'Upcoming maintenance', postId: null })
  const message = notification(2, { type: 'chat.message_received' })
  assert.deepEqual(notificationPresentation(future.type), { label: 'إشعار', iconPath: bellIconPath })
  assert.equal(notificationDestination('provider', future), '/provider/jobs')
  // The chat lives on the job page.
  assert.equal(notificationDestination('provider', message), '/provider/jobs/' + encodeURIComponent(message.postId))

  const token = tokenFor('provider-a', 'provider', 'login')
  let read = false
  let fail = false
  let markAllCount = 0
  const writes = []
  globalThis.fetch = async request => {
    const url = new URL(request.url)
    if (url.pathname === '/v1/auth/login') return Response.json({ accessToken: token })
    if (url.pathname === '/v1/notifications/read-all') {
      writes.push(request.method)
      assert.equal(request.body, null)
      markAllCount++
      read = true
      return Response.json({ updatedCount: 12 })
    }
    assert.equal(url.pathname, '/v1/notifications')
    const { unreadOnly, page: pageNumber, limit, ...extra } = Object.fromEntries(url.searchParams)
    assert.deepEqual(extra, {})
    assert.equal(limit, '10')
    if (fail) return Response.json({ error: { code: 'UNAVAILABLE' } }, { status: 503 })
    if (read && unreadOnly === 'true') return Response.json(page())
    const title = pageNumber === '2' ? 'Second page' : 'Upcoming maintenance'
    return Response.json(page([{ ...future, title, isRead: read, readAt: read ? date : null }],
      { page: Number(pageNumber), total: 12, unreadCount: read ? 0 : 12 }))
  }
  await h.session.signIn(credentials)
  await h.render(() => createElement(MemoryRouter, null, createElement(ProviderLayout)))
  const bell = '.notifications-bell'
  const unreadOnly = '.notifications-filters button:last-child'
  const markAll = '.notifications-footer .notifications-mark'

  await h.click(bell)
  await h.waitFor(() => h.find('.notifications-row'))
  assert.ok(h.find('#provider-nav ' + bell))
  assert.match(h.find('.notifications-kind').textContent, /إشعار/)
  await h.click('.notifications-pages button:last-child')
  await h.waitFor(() => h.find('.notifications-row')?.textContent.includes('Second page'))
  await h.click(unreadOnly)
  await h.waitFor(() => h.find('.notifications-row')?.textContent.includes('Upcoming maintenance'))
  assert.equal(h.find(unreadOnly).getAttribute('aria-pressed'), 'true')
  await h.click(markAll)
  await h.waitFor(() => h.find('[role="dialog"]').textContent.includes('لا توجد إشعارات غير مقروءة.'))
  assert.equal(markAllCount, 1)
  assert.deepEqual(writes, ['POST'])
  assert.equal(h.find(markAll).disabled, true)
  assert.equal(h.find('.notifications-count'), null)

  fail = true
  await h.click(bell)
  await h.click(bell)
  await h.waitFor(() => h.find('[role="alert"]'))
  assert.match(h.find('[role="alert"]').textContent, /تعذّر تحميل الإشعارات/)
  assert.doesNotMatch(h.find('[role="dialog"]').textContent, /لا توجد إشعارات غير مقروءة/)
  fail = false
  await h.click('.notifications-feedback button')
  await h.waitFor(() => h.find('[role="dialog"]').textContent.includes('لا توجد إشعارات غير مقروءة.'))
  assert.equal(h.find('[role="alert"]'), null)
})
