import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToPipeableStream } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { PassThrough } from 'node:stream'

// Vite loads the actual adapters, including import.meta.env, without a second transport.
test('shared provider authentication and cache integration', async t => {
  const server = await createServer({
    configFile: false, envDir: false, appType: 'custom',
    logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, watch: null, ws: false },
    define: {
      'import.meta.env.DEV': 'false',
      'import.meta.env.VITE_API_BASE_URL': '""',
      'import.meta.env.VITE_MOCK_SESSION': '""',
      'import.meta.env.VITE_USE_MOCK_API': '"false"',
    },
  })
  t.after(() => server.close())
  const originalFetch = globalThis.fetch
  const originalWindow = globalThis.window
  globalThis.window = { location: { origin: 'https://absher.test' } }
  t.after(() => { globalThis.fetch = originalFetch; globalThis.window = originalWindow })

  const auth = await server.ssrLoadModule('/src/features/auth/auth.api.ts')
  const session = await server.ssrLoadModule('/src/features/auth/session.ts')
  const { queryKeys } = await server.ssrLoadModule('/src/shared/lib/queryKeys.ts')
  const { subscribeSessionCache } = await server.ssrLoadModule('/src/app/providers/sessionCache.ts')
  const returns = await server.ssrLoadModule('/src/features/auth/returnTo.ts')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const unsubscribe = subscribeSessionCache(client)
  t.after(() => { unsubscribe(); client.clear() })

  let serial = 0
  function grant(role = 'provider', id = 'provider-1') {
    const claims = { sub: id, role, exp: Math.floor(Date.now() / 1000) + 3600, jti: ++serial }
    return { accessToken: `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature` }
  }
  const json = (body, status = 200) => Response.json(body, { status })
  const empty = () => new Response(null, { status: 204 })
  const publicCategories = [{ id: 'public-category', nameEn: 'Public category', nameAr: '', slug: 'public-category', iconName: '', isActive: true }]
  const input = { name: ' Provider ', email: ' PERSON@Example.COM ', phone: ' 123456 ', city: ' City ', password: 'password123' }
  async function signIn(role = 'provider', id = 'provider-1') {
    globalThis.fetch = async () => json(grant(role, id))
    await session.signIn(input)
  }
  function seedPrivateData() {
    client.setQueryData([...queryKeys.providerAccount('provider-1'), 'jobs'], { phone: 'private' })
    client.setQueryData(queryKeys.client('client-1'), { address: 'private' })
    client.setQueryData(queryKeys.categories, publicCategories)
    client.getMutationCache().build(client, { mutationKey: ['provider', 'submit'] })
  }
  function assertPrivateDataCleared() {
    assert.equal(client.getQueryCache().findAll({ queryKey: queryKeys.providerRoot }).length, 0)
    assert.equal(client.getQueryCache().findAll({ queryKey: queryKeys.clientRoot }).length, 0)
    assert.equal(client.getMutationCache().getAll().length, 0)
    assert.deepEqual(client.getQueryData(queryKeys.categories), publicCategories)
  }

  await t.test('both registration endpoints send only the normalized registration fields', async () => {
    for (const role of ['provider', 'client']) {
      let requests = 0
      globalThis.fetch = async request => {
        requests++
        assert.equal(request.url, `https://absher.test/v1/auth/register/${role}`)
        assert.equal(request.method, 'POST')
        assert.equal(request.credentials, 'include')
        if (role === 'provider') {
          assert.deepEqual(await request.json(), { fullName: 'Provider', email: 'person@example.com', phone: '123456', city: 'City', password: 'password123' })
        } else {
          assert.deepEqual(await request.json(), { fullName: 'Provider', email: 'person@example.com', phone: '+963939140550', city: 'City', password: 'password123' })
        }
        return json({ email: 'person@example.com', expiresInSeconds: 600, resendCooldownSeconds: 60 }, 202)
      }
      const otp = await auth[role === 'provider' ? 'registerProvider' : 'registerClient']({ ...input, ...(role === 'client' ? { phone: '+963939140550' } : {}), role: 'admin', confirmPassword: 'password123' })
      assert.deepEqual(otp, { email: 'person@example.com', expiresInSeconds: 600, resendCooldownSeconds: 60 })
      assert.equal(requests, 1)
      assert.notEqual(session.getSession().status, 'authenticated')
    }
  })

  await t.test('registration rejects a response without the verification details', async () => {
    globalThis.fetch = async () => empty()
    await assert.rejects(auth.registerProvider(input), error => error.details.kind === 'invalid-response')
  })

  await t.test('the emailed sign-up code starts the session; resend returns a fresh cooldown', async () => {
    globalThis.fetch = async request => {
      assert.equal(request.url, 'https://absher.test/v1/auth/register/resend')
      assert.deepEqual(await request.json(), { email: 'person@example.com' })
      return json({ email: 'person@example.com', expiresInSeconds: 600, resendCooldownSeconds: 60 }, 202)
    }
    assert.equal((await auth.resendRegistrationCode(' PERSON@Example.COM ')).resendCooldownSeconds, 60)

    globalThis.fetch = async () => json({ error: { code: 'UNAUTHORIZED' } }, 401)
    await assert.rejects(session.completeRegistration({ email: 'person@example.com', code: '000000' }), error => error.details.status === 401)
    assert.notEqual(session.getSession().status, 'authenticated')

    globalThis.fetch = async request => {
      assert.equal(request.url, 'https://absher.test/v1/auth/register/verify')
      assert.equal(request.credentials, 'include')
      assert.deepEqual(await request.json(), { email: 'person@example.com', code: '482910' })
      return json(grant('client', 'client-9'), 201)
    }
    await session.completeRegistration({ email: ' PERSON@Example.COM ', code: '482910' })
    assert.deepEqual(session.getSession(), { status: 'authenticated', user: { id: 'client-9', role: 'client' } })
    globalThis.fetch = async () => empty()
    await session.signOut()
  })

  await t.test('registration errors preserve status and never retry a write', async () => {
    for (const status of [400, 409, 429, 500]) {
      let requests = 0
      globalThis.fetch = async () => { requests++; return json({ message: 'Rejected' }, status) }
      await assert.rejects(auth.registerProvider(input), error => error.details.status === status)
      assert.equal(requests, 1)
    }
  })

  await t.test('login uses the common endpoint and trusts the returned role', async () => {
    globalThis.fetch = async request => {
      assert.equal(request.url, 'https://absher.test/v1/auth/login')
      assert.deepEqual(await request.json(), { email: 'person@example.com', password: 'password123' })
      return json(grant())
    }
    await session.signIn(input)
    assert.deepEqual(session.getSession(), { status: 'authenticated', user: { id: 'provider-1', role: 'provider' } })
  })

  await t.test('return URLs preserve deep links and reject another role or external destination', () => {
    assert.equal(returns.getProviderReturnTo('/provider/jobs/job-1?page=2#contact'), '/provider/jobs/job-1?page=2#contact')
    assert.equal(returns.getClientReturnTo('/client/posts'), '/client/posts')
    for (const value of ['/client/posts', '//other.test/provider', 'https://other.test/provider', '/provider-extra', '/provider/../client', '/\\other.test/provider', null, {}]) {
      assert.equal(returns.getProviderReturnTo(value), undefined)
    }
    assert.equal(returns.getClientReturnTo('/provider/jobs'), undefined)
    assert.equal(returns.getRoleReturnTo('/provider', 'admin'), undefined)
    assert.equal(returns.getRoleHome('provider'), '/provider')
    assert.equal(returns.getRoleHome('client'), '/client/home')
    assert.equal(returns.getRoleHome('admin'), null)
  })

  await t.test('concurrent unauthorized reads share one refresh and replay once', async () => {
    await signIn()
    let refreshes = 0
    const reads = new Map()
    globalThis.fetch = async request => {
      if (request.url.endsWith('/auth/refresh')) {
        refreshes++
        assert.equal(request.credentials, 'include')
        await new Promise(resolve => setImmediate(resolve))
        return json(grant())
      }
      assert.match(request.headers.get('Authorization'), /^Bearer /)
      const count = (reads.get(request.url) ?? 0) + 1
      reads.set(request.url, count)
      return count === 1 ? json({}, 401) : json({ ok: true })
    }
    assert.deepEqual(await Promise.all([session.authenticatedRequest('/offers/mine'), session.authenticatedRequest('/payments/earnings')]), [{ ok: true }, { ok: true }])
    assert.equal(refreshes, 1)
    assert.deepEqual([...reads.values()], [2, 2])
  })

  await t.test('unauthorized writes refresh but are not automatically resubmitted', async () => {
    await signIn()
    let writes = 0, refreshes = 0
    globalThis.fetch = async request => {
      if (request.url.endsWith('/auth/refresh')) { refreshes++; return json(grant()) }
      writes++
      return json({}, 401)
    }
    await assert.rejects(session.authenticatedRequest('/posts/post-1/offers', { method: 'POST', json: { offeredPrice: '10.00' } }))
    assert.equal(writes, 1)
    assert.equal(refreshes, 1)
  })

  await t.test('failed refresh removes the provider session and private caches', async () => {
    await signIn()
    seedPrivateData()
    globalThis.fetch = async () => json({}, 401)
    await assert.rejects(session.authenticatedRequest('/offers/mine'))
    assert.equal(session.getSession().status, 'guest')
    assertPrivateDataCleared()
  })

  await t.test('temporary and malformed refresh failures remove authentication and private data', async () => {
    for (const [response, expected] of [[() => json({}, 503), 'unavailable'], [() => json({ accessToken: 'invalid' }), 'guest']]) {
      await signIn()
      seedPrivateData()
      globalThis.fetch = async request => request.url.endsWith('/auth/refresh') ? response() : json({}, 401)
      await assert.rejects(session.authenticatedRequest('/offers/mine'))
      assert.equal(session.getSession().status, expected)
      assertPrivateDataCleared()
      if (expected === 'unavailable') {
        globalThis.fetch = async () => json(grant())
        await session.restoreSession()
        assert.equal(session.getSession().status, 'authenticated')
      }
    }
  })

  await t.test('stalled refresh times out after 15 seconds and releases a pending logout', async t => {
    await signIn()
    seedPrivateData()
    t.mock.timers.enable({ apis: ['setTimeout'] })
    let refreshSignal
    globalThis.fetch = async request => {
      if (request.url.endsWith('/auth/refresh')) { refreshSignal = request.signal; return new Promise(() => {}) }
      return request.url.endsWith('/auth/logout') ? empty() : json({}, 401)
    }
    const read = session.authenticatedRequest('/offers/mine').catch(() => undefined)
    while (!refreshSignal) await new Promise(resolve => setImmediate(resolve))
    const leaving = session.signOut()
    t.mock.timers.tick(15_000)
    await Promise.all([read, leaving])
    assert.equal(refreshSignal.aborted, true)
    assert.equal(session.getSession().status, 'guest')
    assert.equal(session.getSession().logout, 'done')
    assertPrivateDataCleared()
    t.mock.timers.reset()
    await signIn()
    assert.equal(session.getSession().status, 'authenticated')
  })

  await t.test('gateway deadline covers stalled bodies; caller cancellation remains an abort', async () => {
    const { gatewayRequest } = await server.ssrLoadModule('/src/shared/api/httpClient.ts')
    globalThis.fetch = async () => new Response(new ReadableStream({ start() {} }), { headers: { 'Content-Type': 'application/json' } })
    await assert.rejects(gatewayRequest('/deadline-test', { timeoutMs: 10 }), error => error.details.kind === 'timeout')
    globalThis.fetch = () => new Promise(() => {})
    const controller = new AbortController()
    const read = gatewayRequest('/abort-test', { signal: controller.signal })
    controller.abort()
    await assert.rejects(read, { name: 'AbortError' })
  })

  await t.test('logout clears cached queries, aborts in-flight private reads, and uses shared logout', async () => {
    await signIn()
    seedPrivateData()
    let signal
    const pending = client.fetchQuery({
      queryKey: [...queryKeys.providerAccount('provider-1'), 'pending'],
      queryFn: context => { signal = context.signal; return new Promise(() => {}) },
    }).catch(() => undefined)
    globalThis.fetch = async request => {
      assert.equal(request.url, 'https://absher.test/v1/auth/logout')
      assert.equal(request.method, 'POST')
      assert.equal(request.credentials, 'include')
      assert.match(request.headers.get('Authorization'), /^Bearer /)
      return empty()
    }
    await session.signOut()
    await pending
    assert.equal(signal.aborted, true)
    assert.equal(session.getSession().status, 'guest')
    assertPrivateDataCleared()
  })

  await t.test('switching provider accounts or roles clears previous private state', async () => {
    for (const [role, id] of [['provider', 'provider-2'], ['client', 'client-1']]) {
      await signIn()
      seedPrivateData()
      await signIn(role, id)
      assertPrivateDataCleared()
      assert.deepEqual(session.getSession().user, { role, id })
    }
  })

  await t.test('failed logout still clears local private state', async () => {
    await signIn()
    seedPrivateData()
    globalThis.fetch = async () => json({}, 503)
    await session.signOut()
    assert.deepEqual(session.getSession(), { status: 'guest', logout: 'failed' })
    assertPrivateDataCleared()
  })

  await t.test('provider routes render only for a provider, including direct detail URLs', async () => {
    const { AppRoutes } = await server.ssrLoadModule('/src/app/router/AppRouter.tsx')
    const { SessionContext } = await server.ssrLoadModule('/src/app/providers/session.ts')
    async function render(path, value) {
      const element = createElement(QueryClientProvider, { client }, createElement(SessionContext, { value },
        createElement(MemoryRouter, { initialEntries: [path] }, createElement(AppRoutes))))
      return new Promise((resolve, reject) => {
        const output = new PassThrough()
        let html = ''
        output.on('data', chunk => { html += chunk })
        output.on('end', () => resolve(html))
        const stream = renderToPipeableStream(element, {
          onAllReady() { stream.pipe(output) }, onError: reject,
        })
      })
    }
    const paths = [
      ['/provider', 'لوحة المزوّد'], ['/provider/posts', 'الطلبات المفتوحة'],
      ['/provider/posts/post-1?city=City#details', 'تفاصيل الطلب'],
      ['/provider/offers', 'عروضي'], ['/provider/jobs', 'أعمالي الجارية'],
      ['/provider/jobs/post-1', 'جارٍ تحميل العمل'],
      ['/provider/profile', 'ملفي الشخصي'], ['/provider/earnings', 'الأرباح'],
    ]
    for (const [path, title] of paths) {
      const allowed = await render(path, { status: 'authenticated', user: { id: 'provider-1', role: 'provider' } })
      assert.ok(allowed.includes(title), path)
      assert.match(allowed, /Provider navigation|تنقل مزود الخدمة/)
      for (const value of [{ status: 'guest' }, { status: 'loading' }, { status: 'unavailable' },
        { status: 'authenticated', user: { id: 'client-1', role: 'client' } },
        { status: 'authenticated', user: { id: 'admin-1', role: 'admin' } }]) {
        const denied = await render(path, value)
        assert.doesNotMatch(denied, /Provider navigation|تنقل مزود الخدمة|This feature is not available yet/)
        if (value.status === 'loading') assert.match(denied, /جارٍ التحقق من جلستك/)
        if (value.status === 'unavailable') assert.match(denied, /إعادة المحاولة/)
      }
    }
    const deniedClient = await render('/client/posts', { status: 'authenticated', user: { id: 'provider-1', role: 'provider' } })
    assert.doesNotMatch(deniedClient, /Client navigation/)
    const form = await render('/register/provider', { status: 'guest' })
    for (const name of ['firstName', 'lastName', 'email', 'phone', 'city', 'password']) assert.ok(form.includes(`name="${name}"`))
    assert.doesNotMatch(form, /name="confirmPassword"/)
    assert.match(form, /minLength="8"/)
    assert.doesNotMatch(form, /name="role"/)
  })

  await t.test('development mock preserves the registered provider role through login, refresh, and logout', async () => {
    const values = new Map()
    const originalStorage = globalThis.sessionStorage
    globalThis.sessionStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
    try {
      const { mockAuth } = await server.ssrLoadModule('/src/mocks/auth.ts')
      assert.equal(mockAuth.refresh(), null)
      mockAuth.register('provider')
      assert.equal(mockAuth.refresh(), null)
      assert.equal(mockAuth.login().user.role, 'provider')
      assert.equal(mockAuth.refresh().user.role, 'provider')
      mockAuth.logout()
      assert.equal(mockAuth.refresh(), null)
      assert.equal(mockAuth.login().user.role, 'provider')
      mockAuth.logout()
      mockAuth.register('client')
      assert.equal(mockAuth.login().user.role, 'client')
      assert.deepEqual([...values.values()], ['client', 'client'])
    } finally {
      globalThis.sessionStorage = originalStorage
    }
  })
})
