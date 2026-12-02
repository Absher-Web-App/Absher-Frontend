import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'

const profile = { id: 'profile-1', displayName: 'Demo provider', city: 'City', photoUrl: null, bio: 'Original bio', avgRating: '4.8', completedJobsCount: '12' }
const post = { id: 'post-1', category: { id: 'category-1', nameEn: 'Gateway category' }, description: 'Public request',
  city: 'City', area: 'Area', maxPrice: '50.00', timingType: 'scheduled', expiresAt: null, scheduledAt: '2099-01-01T10:00:00Z', status: 'open', offersCount: 2 }

async function setup(t, mock = false) {
  const server = await createServer({
    configFile: false, envDir: false, appType: 'custom', logLevel: 'error',
    optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, watch: null, ws: false },
    define: { 'import.meta.env.DEV': String(mock), 'import.meta.env.VITE_USE_MOCK_API': JSON.stringify(String(mock)),
      'import.meta.env.VITE_API_BASE_URL': '""', 'import.meta.env.VITE_MOCK_SESSION': '""' },
  })
  t.after(() => server.close())
  const original = { fetch: globalThis.fetch, window: globalThis.window, sessionStorage: globalThis.sessionStorage }
  const storage = new Map()
  globalThis.window = { location: { origin: 'https://absher.test' } }
  globalThis.sessionStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  t.after(() => Object.assign(globalThis, original))
  const load = path => server.ssrLoadModule('/src/' + path)
  const session = await load('features/auth/session.ts')
  const auth = await load('features/auth/auth.api.ts')
  const { queryKeys } = await load('shared/lib/queryKeys.ts')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { subscribeSessionCache } = await load('app/providers/sessionCache.ts')
  const unsubscribe = subscribeSessionCache(client)
  t.after(() => { unsubscribe(); client.clear() })
  async function login(role = 'provider', id = 'account-1') {
    if (mock) await auth.registerProvider({ name: 'Demo', email: 'demo@example.test', phone: '123', city: 'City', password: 'password' })
    else globalThis.fetch = async () => Response.json({ accessToken: `head.${Buffer.from(JSON.stringify({ sub: id, role, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.signature` })
    await session.signIn({ email: 'demo@example.test', password: 'password' })
  }
  await login()
  return { load, session, client, queryKeys, login }
}

test('Provider gateway adapters and cache boundaries', async t => {
  const { load, session, client, queryKeys, login } = await setup(t)
  const profileApi = await load('features/provider/profile/profile.api.ts')
  const profileQueries = await load('features/provider/profile/profile.queries.ts')
  const { updateProfileOptions } = await load('features/provider/profile/profile.mutations.ts')
  const { getOpenPosts } = await load('features/provider/feed/feed.api.ts')
  const { openPostsOptions } = await load('features/provider/feed/feed.queries.ts')
  const { feedFiltersSchema } = await load('features/provider/feed/feedFilters.schema.ts')
  const { getCategories } = await load('features/categories/categories.api.ts')
  const filters = feedFiltersSchema.parse({ categoryId: 'category-1', city: 'City', area: 'Area', timingType: 'scheduled', maxPrice: '50', pageSize: 10 })

  await t.test('feed requests only public gateway filters and caches only public post fields', async () => {
    globalThis.fetch = async request => {
      const url = new URL(request.url)
      assert.equal(url.pathname, '/v1/posts')
      assert.deepEqual(Object.fromEntries(url.searchParams), { categoryId: 'category-1', city: 'City', area: 'Area', timingType: 'scheduled', maxPrice: '50.00', page: '1', pageSize: '10' })
      assert.match(request.headers.get('Authorization'), /^Bearer /)
      return Response.json({ page: 1, pageSize: 10, total: 1, items: [{ ...post, exactAddress: 'secret', phone: 'secret', latitude: 1, longitude: 2, adminNotes: 'secret' }] })
    }
    const options = openPostsOptions('account-1', filters)
    assert.deepEqual((await client.fetchQuery(options)).items, [post])
    assert.doesNotMatch(JSON.stringify(client.getQueryData(options.queryKey)), /secret|latitude|longitude/)
    assert.notDeepEqual(options.queryKey, openPostsOptions('account-2', filters).queryKey)
    assert.notDeepEqual(options.queryKey, openPostsOptions('account-1', { ...filters, page: 2 }).queryKey)
    assert.notDeepEqual(options.queryKey, openPostsOptions('account-1', { ...filters, city: 'Other' }).queryKey)
  })

  await t.test('own-profile lookup stays disabled without a confirmed identity mapping', () => {
    assert.equal(profileApi.resolveOwnProfileId('account-1'), null)
    assert.equal(profileQueries.ownProfileOptions('account-1', null).enabled, false)
  })

  await t.test('profile reads validate identity and only bio is sent in PATCH', async () => {
    let updated = profile
    let reads = 0, writes = 0
    globalThis.fetch = async request => {
      const path = new URL(request.url).pathname
      if (request.method === 'PATCH') {
        assert.equal(path, '/v1/providers/me')
        assert.deepEqual(await request.json(), { bio: 'Updated bio' })
        writes++
        updated = { ...updated, bio: 'Updated bio' }
        return new Response(null, { status: 204 })
      }
      reads++
      assert.equal(path, '/v1/providers/profile-1')
      return Response.json({ ...updated, phone: 'secret', adminNotes: 'secret' })
    }
    const options = profileQueries.ownProfileOptions('account-1', profile.id)
    const before = await client.fetchQuery(options)
    assert.equal(before.completedJobsCount, 12)
    assert.equal(before.avgRating, 4.8)
    assert.doesNotMatch(JSON.stringify(before), /secret/)
    client.setQueryData(queryKeys.providerProfile(profile.id), before)
    const mutation = client.getMutationCache().build(client, updateProfileOptions(client, 'account-1', profile.id))
    await mutation.execute({ bio: ' Updated bio ', avgRating: 5, completedJobsCount: 100, photoUrl: 'ignored' })
    assert.equal(client.getQueryState(options.queryKey).isInvalidated, true)
    assert.equal(client.getQueryState(queryKeys.providerProfile(profile.id)).isInvalidated, true)
    assert.equal((await client.fetchQuery(options)).bio, 'Updated bio')
    assert.equal(writes, 1)
    assert.equal(reads, 2)
  })

  await t.test('profile errors propagate without retrying writes or overwriting statistics', async () => {
    for (const status of [400, 403, 404, 409, 429, 503]) {
      let requests = 0
      globalThis.fetch = async () => { requests++; return Response.json({}, { status }) }
      await assert.rejects(profileApi.getProviderProfile('account-1', profile.id, new AbortController().signal), error => error.details.status === status)
      const mutation = client.getMutationCache().build(client, updateProfileOptions(client, 'account-1', profile.id))
      await assert.rejects(mutation.execute({ bio: 'Attempted update' }), error => error.details.status === status)
      assert.equal(requests, 2)
      assert.equal(client.getQueryData(profileQueries.ownProfileKey('account-1', profile.id)).bio, 'Updated bio')
    }
  })

  await t.test('shared categories retain backend names and exclude inactive/private fields', async () => {
    const category = { id: 'category-1', nameEn: 'Gateway category', nameAr: 'اسم', slug: 'backend-slug', iconName: 'icon', isActive: true }
    globalThis.fetch = async request => {
      assert.equal(new URL(request.url).pathname, '/v1/categories')
      return Response.json([{ ...category, adminNotes: 'secret' }, { ...category, id: 'inactive', isActive: false }])
    }
    assert.deepEqual(await getCategories(), [category])
    globalThis.fetch = async () => Response.json([])
    assert.deepEqual(await getCategories(), [])
    globalThis.fetch = async () => Response.json([{ id: 'broken' }])
    await assert.rejects(getCategories(), error => error.details.kind === 'invalid-response')
    for (const items of [[{ ...category, id: '' }], [{ ...category, id: ' ' }], [category, category]]) {
      globalThis.fetch = async () => Response.json(items)
      await assert.rejects(getCategories(), error => error.details.kind === 'invalid-response')
    }
    globalThis.fetch = async () => Response.json({}, { status: 503 })
    await assert.rejects(getCategories(), error => error.details.status === 503)
  })

  await t.test('feed failures remain errors rather than empty results and query cancellation is forwarded', async () => {
    globalThis.fetch = async () => Response.json({}, { status: 403 })
    await assert.rejects(getOpenPosts('account-1', filters, new AbortController().signal), error => error.details.status === 403)
    const controller = new AbortController()
    globalThis.fetch = request => new Promise((_resolve, reject) => {
      request.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
    })
    const read = getOpenPosts('account-1', filters, controller.signal)
    controller.abort()
    await assert.rejects(read, { name: 'AbortError' })
  })

  await t.test('wrong-role requests and responses after account changes cannot enter the Provider cache', async () => {
    let respond
    globalThis.fetch = () => new Promise(resolve => { respond = resolve })
    const read = getOpenPosts('account-1', filters, new AbortController().signal)
    await login('provider', 'account-2')
    respond(Response.json({ page: 1, pageSize: 10, total: 1, items: [post] }))
    await assert.rejects(read, { name: 'AbortError' })
    assert.equal(client.getQueryCache().findAll({ queryKey: queryKeys.providerRoot }).length, 0)
    await login('client', 'client-1')
    globalThis.fetch = () => { throw new Error('Must not call the gateway') }
    await assert.rejects(getOpenPosts('client-1', filters, new AbortController().signal), error => error.details.status === 403)
    await assert.rejects(profileApi.updateProviderProfile('client-1', { bio: 'No' }), error => error.details.status === 403)
    assert.equal(session.getSession().user.role, 'client')
  })
})

test('mock Provider flow and rendered profile/feed states', async t => {
  const { load, session, client, queryKeys } = await setup(t, true)
  const profileApi = await load('features/provider/profile/profile.api.ts')
  const { ownProfileOptions } = await load('features/provider/profile/profile.queries.ts')
  const { openPostsOptions } = await load('features/provider/feed/feed.queries.ts')
  const { feedFiltersSchema } = await load('features/provider/feed/feedFilters.schema.ts')
  const { getCategories } = await load('features/categories/categories.api.ts')
  const { SessionContext } = await load('app/providers/session.ts')
  const { ProviderProfilePage } = await load('pages/provider/ProviderProfilePage.tsx')
  const { PostFeedPage } = await load('pages/provider/PostFeedPage.tsx')
  const accountId = session.getSession().user.id
  const profileId = profileApi.resolveOwnProfileId(accountId)
  assert.notEqual(profileId, accountId)
  const profileOptions = ownProfileOptions(accountId, profileId)
  await client.fetchQuery(profileOptions)
  const categories = await getCategories()
  client.setQueryData(queryKeys.categories, categories)
  const feedOptions = openPostsOptions(accountId, feedFiltersSchema.parse({}))
  await client.fetchQuery(feedOptions)

  function render(Component, path) {
    return renderToString(createElement(QueryClientProvider, { client }, createElement(SessionContext, { value: session.getSession() },
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(Component)))))
  }
  const profileHtml = render(ProviderProfilePage, '/provider/profile')
  assert.match(profileHtml, /Not rated yet/)
  assert.match(profileHtml, /name="bio"/)
  assert.doesNotMatch(profileHtml, /name="(?:avgRating|completedJobsCount|photoUrl)"/)
  assert.match(profileHtml, /No profile photo/)
  await profileApi.updateProviderProfile(accountId, { bio: 'Updated in mock' })
  await client.fetchQuery(profileOptions)
  assert.match(render(ProviderProfilePage, '/provider/profile'), /Updated in mock/)

  const feedHtml = render(PostFeedPage, '/provider/posts')
  assert.match(feedHtml, /السعر الأقصى/)
  assert.match(feedHtml, /client-request-grid/)
  for (const category of categories) assert.ok(feedHtml.includes(category.nameAr || category.nameEn))
  assert.doesNotMatch(feedHtml, /expired-post|assigned-post|exactAddress|latitude|longitude/)
  assert.match(feedHtml, /مراد تنفيذه|يُغلق استقبال العروض/)
  const emptyFilters = feedFiltersSchema.parse({ city: 'Nowhere' })
  await client.fetchQuery(openPostsOptions(accountId, emptyFilters))
  assert.match(render(PostFeedPage, '/provider/posts?city=Nowhere'), /لا توجد طلبات مفتوحة تطابق/)
  assert.match(render(PostFeedPage, '/provider/posts?sort=unconfirmed'), /ترتيباً غير مدعوم/)
  assert.match(render(PostFeedPage, '/provider/posts?city=NotFetched'), /جارٍ تحميل الطلبات المفتوحة/)

  await session.signOut()
  assert.equal(client.getQueryCache().findAll({ queryKey: queryKeys.providerRoot }).length, 0)
  assert.deepEqual(client.getQueryData(queryKeys.categories), categories)
})
