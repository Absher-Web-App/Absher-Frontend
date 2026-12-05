import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router'

const post = { id: 'post-1', category: { id: 'category-1', nameEn: 'Gateway category' }, description: 'Public request',
  city: 'City', area: 'Area', maxPrice: '50.00', timingType: 'scheduled', expiresAt: null, scheduledAt: '2099-01-01T10:00:00Z', status: 'open', offersCount: 2 }

function requestToken(id, role) {
  return `head.${Buffer.from(JSON.stringify({ sub: id, role, exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.signature`
}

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
    else globalThis.fetch = async () => Response.json({ accessToken: requestToken(id, role) })
    await session.signIn({ email: 'demo@example.test', password: 'password' })
  }
  await login()
  return { load, session, client, queryKeys, login }
}

test('Provider gateway adapters and cache boundaries', async t => {
  const { load, session, client, queryKeys, login } = await setup(t)
  const profileApi = await load('features/provider/profile/profile.api.ts')
  const profileQueries = await load('features/provider/profile/profile.queries.ts')
  const { updateProfileOptions, uploadVerificationForProfile } = await load('features/provider/profile/profile.mutations.ts')
  const { getOpenPosts } = await load('features/provider/feed/feed.api.ts')
  const { openPostsOptions } = await load('features/provider/feed/feed.queries.ts')
  const { feedFiltersSchema } = await load('features/provider/feed/feedFilters.schema.ts')
  const { getCategories } = await load('features/categories/categories.api.ts')
  const filters = feedFiltersSchema.parse({ categoryId: 'category-1', city: 'City', area: 'Area', timingType: 'scheduled', maxPrice: '50', pageSize: 10 })

  await t.test('feed requests only public gateway filters and caches only public post fields', async () => {
    globalThis.fetch = async request => {
      const url = new URL(request.url)
      assert.equal(url.pathname, '/v1/posts')
      assert.deepEqual(Object.fromEntries(url.searchParams), { limit: '10', categoryId: 'category-1', city: 'City', timingType: 'scheduled', maxPrice: '50.00' })
      assert.match(request.headers.get('Authorization'), /^Bearer /)
      return Response.json({ nextCursor: 'opaque+cursor=', data: [{ ...post, exactAddress: 'secret', phone: 'secret', latitude: 1, longitude: 2, adminNotes: 'secret' }] })
    }
    const options = openPostsOptions('account-1', filters)
    assert.deepEqual(await client.fetchQuery(options), { items: [post], nextCursor: 'opaque+cursor=' })
    assert.doesNotMatch(JSON.stringify(client.getQueryData(options.queryKey)), /secret|latitude|longitude/)
    assert.notDeepEqual(options.queryKey, openPostsOptions('account-2', filters).queryKey)
    assert.notDeepEqual(options.queryKey, openPostsOptions('account-1', { ...filters, page: 2 }).queryKey)
    assert.notDeepEqual(options.queryKey, openPostsOptions('account-1', { ...filters, city: 'Other' }).queryKey)
    globalThis.fetch = request => {
      assert.equal(new URL(request.url).searchParams.get('cursor'), 'opaque+cursor=')
      return Response.json({ data: [], nextCursor: null })
    }
    assert.deepEqual(await client.fetchQuery(openPostsOptions('account-1', { ...filters, page: 2 }, 'opaque+cursor=')),
      { items: [], nextCursor: null })
  })

  await t.test('own-profile lookup uses the signed-in account', () => {
    assert.equal(profileApi.resolveOwnProfileId('account-1'), 'account-1')
    assert.equal(profileQueries.ownProfileOptions('account-1', 'account-1').enabled, true)
    assert.equal(profileQueries.ownProfileOptions('', null).enabled, false)
    assert.equal(profileQueries.ownProfileOptions('account-1', null).enabled, false)
  })

  const liveProfile = { userId: 'account-1', fullName: 'Demo provider', city: 'City', avatarUrl: null,
    bio: 'Original bio', avgRating: 4.8, completedJobsCount: 12, verificationStatus: 'unverified',
    hasIdDocument: false, verificationRejectionReason: null }

  await t.test('profile reads validate identity and only bio is sent in PATCH', async () => {
    let updated = liveProfile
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
      assert.equal(path, '/v1/providers/me')
      return Response.json({ ...updated, phone: 'secret', adminNotes: 'secret' })
    }
    const options = profileQueries.ownProfileOptions('account-1', 'account-1')
    const before = await client.fetchQuery(options)
    assert.equal(before.completedJobsCount, 12)
    assert.equal(before.avgRating, 4.8)
    assert.equal(before.verification.verificationStatus, 'unverified')
    assert.doesNotMatch(JSON.stringify(before), /secret/)
    const { verification: _verification, ...publicProfile } = before
    client.setQueryData(queryKeys.providerProfile('account-1'), publicProfile)
    const mutation = client.getMutationCache().build(client, updateProfileOptions(client, 'account-1', 'account-1'))
    await mutation.execute({ bio: ' Updated bio ', avgRating: 5, completedJobsCount: 100, photoUrl: 'ignored' })
    assert.equal(client.getQueryState(options.queryKey).isInvalidated, true)
    assert.equal(client.getQueryState(queryKeys.providerProfile('account-1')).isInvalidated, true)
    assert.equal((await client.fetchQuery(options)).bio, 'Updated bio')
    assert.equal(writes, 1)
    assert.equal(reads, 2)
  })

  const verificationFile = new File(['image'], 'id.png', { type: 'image/png' })
  const verificationKey = profileQueries.ownProfileKey('account-1', 'account-1')

  await t.test('verification rejects invalid files before calling the gateway', async () => {
    let calls = 0
    globalThis.fetch = async () => { calls++; throw new Error('Unexpected request') }
    for (const file of [new File(['id'], 'id.png', { type: 'text/plain' }),
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })]) {
      await assert.rejects(profileApi.submitProviderVerification('account-1', file), { name: 'ZodError' })
    }
    assert.equal(calls, 0)
  })

  await t.test('verification sends one multipart file and keeps only review metadata', async () => {
    const publicKey = queryKeys.providerProfile('account-1')
    const publicProfile = client.getQueryData(publicKey)
    const mutations = client.getMutationCache().getAll().length
    globalThis.fetch = async request => {
      assert.equal(new URL(request.url).pathname, '/v1/providers/me/verification')
      assert.equal(request.method, 'POST')
      assert.match(request.headers.get('Content-Type'), /^multipart\/form-data; boundary=.+/)
      assert.match(request.headers.get('Authorization'), /^Bearer /)
      const body = await request.formData()
      assert.deepEqual([...body.keys()], ['file'])
      assert.equal(body.get('file').type, 'image/png')
      assert.equal(body.get('file').name, 'id.png')
      assert.equal(await body.get('file').text(), 'image')
      return Response.json({ ...liveProfile, verificationStatus: 'pending', hasIdDocument: true, idDocumentUrl: 'private' })
    }
    const signal = new AbortController().signal
    await uploadVerificationForProfile(client, 'account-1', 'account-1', verificationFile, signal)
    const result = client.getQueryData(verificationKey)
    assert.deepEqual(result.verification, { verificationStatus: 'pending', hasIdDocument: true, verificationRejectionReason: null })
    assert.equal(result.avgRating, 4.8)
    assert.equal(result.completedJobsCount, 12)
    assert.equal(result.bio, 'Updated bio')
    assert.doesNotMatch(JSON.stringify(result), /private/)
    assert.equal(client.getQueryData(publicKey), publicProfile)
    assert.equal(client.getMutationCache().getAll().length, mutations)
    globalThis.fetch = async () => Response.json({ ...liveProfile, verificationStatus: 'unknown' })
    await assert.rejects(profileApi.submitProviderVerification('account-1', verificationFile), error => error.details.kind === 'invalid-response')
    globalThis.fetch = async () => Response.json({ ...liveProfile, userId: 'other-account' })
    await assert.rejects(profileApi.getProviderProfile('account-1', 'account-1', signal), error => error.details.kind === 'invalid-response')
  })

  await t.test('409 and 413 upload errors preserve cached profile statistics', async () => {
    const before = client.getQueryData(verificationKey)
    for (const status of [409, 413]) {
      let writes = 0
      globalThis.fetch = async request => {
        assert.equal(request.method, 'POST')
        writes++
        return Response.json({ error: { code: 'TEST', message: 'Rejected', details: null } }, { status })
      }
      await assert.rejects(uploadVerificationForProfile(client, 'account-1', 'account-1', verificationFile, new AbortController().signal),
        error => error.details.status === status)
      assert.equal(writes, 1)
      assert.equal(client.getQueryData(verificationKey), before)
    }
  })

  await t.test('verification POST is never replayed after a 401', async () => {
    const before = client.getQueryData(verificationKey)
    const paths = []
    globalThis.fetch = async request => {
      const path = new URL(request.url).pathname
      paths.push(path)
      if (path === '/v1/auth/refresh') {
        return Response.json({ accessToken: requestToken('account-1', 'provider') })
      }
      return Response.json({}, { status: 401 })
    }
    await assert.rejects(profileApi.submitProviderVerification('account-1', verificationFile), error => error.details.status === 401)
    assert.deepEqual(paths, ['/v1/providers/me/verification', '/v1/auth/refresh'])
    assert.equal(client.getQueryData(verificationKey), before)
  })

  await t.test('profile errors propagate without retrying writes or overwriting statistics', async () => {
    for (const status of [400, 403, 404, 409, 429, 503]) {
      let requests = 0
      globalThis.fetch = async () => { requests++; return Response.json({}, { status }) }
      await assert.rejects(profileApi.getProviderProfile('account-1', 'account-1', new AbortController().signal), error => error.details.status === status)
      const mutation = client.getMutationCache().build(client, updateProfileOptions(client, 'account-1', 'account-1'))
      await assert.rejects(mutation.execute({ bio: 'Attempted update' }), error => error.details.status === status)
      assert.equal(requests, 2)
      assert.equal(client.getQueryData(profileQueries.ownProfileKey('account-1', 'account-1')).bio, 'Updated bio')
    }
  })

  await t.test('shared categories retain backend names and exclude inactive/private fields', async () => {
    const category = { id: 'category-1', nameEn: 'Gateway category', nameAr: 'اسم', slug: 'backend-slug', iconName: 'icon', isActive: true }
    globalThis.fetch = async request => {
      assert.equal(new URL(request.url).pathname, '/v1/categories')
      return Response.json({ data: [{ ...category, adminNotes: 'secret' }, { ...category, id: 'inactive', isActive: false }] })
    }
    assert.deepEqual(await getCategories(), [category])
    globalThis.fetch = async () => Response.json({ data: [] })
    assert.deepEqual(await getCategories(), [])
    globalThis.fetch = async () => Response.json({ data: [{ id: 'broken' }] })
    await assert.rejects(getCategories(), error => error.details.kind === 'invalid-response')
    for (const items of [[{ ...category, id: '' }], [{ ...category, id: ' ' }], [category, category]]) {
      globalThis.fetch = async () => Response.json({ data: items })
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

  await t.test('a delayed upload cannot repopulate the previous session cache', async () => {
    let respond
    globalThis.fetch = () => new Promise(resolve => { respond = resolve })
    const upload = uploadVerificationForProfile(client, 'account-1', 'account-1', verificationFile, new AbortController().signal)
    await login('provider', 'account-1')
    respond(Response.json({ ...liveProfile, verificationStatus: 'pending', hasIdDocument: true }))
    await assert.rejects(upload, { name: 'AbortError' })
    assert.equal(client.getQueryData(verificationKey), undefined)
  })

  await t.test('wrong-role requests and responses after account changes cannot enter the Provider cache', async () => {
    let respond
    globalThis.fetch = () => new Promise(resolve => { respond = resolve })
    const read = getOpenPosts('account-1', filters, new AbortController().signal)
    await login('provider', 'account-2')
    respond(Response.json({ data: [post], nextCursor: null }))
    await assert.rejects(read, { name: 'AbortError' })
    assert.equal(client.getQueryCache().findAll({ queryKey: queryKeys.providerRoot }).length, 0)
    await login('client', 'client-1')
    globalThis.fetch = () => { throw new Error('Must not call the gateway') }
    await assert.rejects(getOpenPosts('client-1', filters, new AbortController().signal), error => error.details.status === 403)
    await assert.rejects(profileApi.updateProviderProfile('client-1', { bio: 'No' }), error => error.details.status === 403)
    assert.equal(session.getSession().user.role, 'client')
  })
})

test('live marketplace adapters support the lifecycle and scope contact to active jobs', async t => {
  const profile = { userId: 'account-1', fullName: 'Demo provider', city: 'City', avatarUrl: null, bio: 'Original bio', avgRating: 4.8, completedJobsCount: 12 }
  const { load, login } = await setup(t)
  const { createPost, cancelOpenPost, getMyPosts } = await load('features/client/posts/posts.api.ts')
  const { createPostSchema } = await load('features/client/posts/createPost.schema.ts')
  const { offersSource, offerActionSource, jobSource, completeAndRateSource, paymentSource, providerSource } = await load('features/client/clientSources.ts')
  const { getOfferEligibility, submitProviderOffer } = await load('features/provider/offers/submit-offer.api.ts')
  const { myOffersSource, jobActionSource, earningsSource } = await load('features/provider/providerSources.ts')
  const { fetchActiveJobs } = await load('features/provider/jobs/jobs.api.ts')
  const { fetchEarnings } = await load('features/provider/earnings/earnings.api.ts')
  const signal = new AbortController().signal
  const owner = 'client-1'
  const livePost = { ...post, clientId: owner, maxPrice: 50, isExpired: false, assignedProviderId: null,
    exactAddress: 'Private address', latitude: 0, longitude: 0, counterpartyPhone: null }
  const bid = { id: 'offer-1', postId: post.id, offeredPrice: 40, status: 'pending', createdAt: '2026-12-01T10:00:00Z' }
  const payment = { id: 'payment-1', postId: post.id, offerId: bid.id, totalAmount: 40, status: 'held',
    providerPayoutAmount: 0, clientRefundAmount: 0, platformFeeAmount: 0, heldAt: bid.createdAt, settledAt: null }
  let hasBid = false
  let status = 'open'
  function attachGateway() {
    globalThis.fetch = async request => {
      const { pathname, searchParams } = new URL(request.url)
      const query = Object.fromEntries(searchParams)
      const view = { ...livePost, status, assignedProviderId: bid.status === 'accepted' ? profile.userId : null,
        counterpartyPhone: '+966500000001' }
      assert.match(request.headers.get('Authorization'), /^Bearer /)
      switch (`${request.method} ${pathname}`) {
        case 'POST /v1/posts':
          assert.deepEqual(await request.json(), { categoryId: post.category.id, description: post.description,
            city: post.city, area: post.area, maxPrice: 50, timingType: 'scheduled', scheduledAt: post.scheduledAt,
            exactAddress: livePost.exactAddress, latitude: 0, longitude: 0 })
          return Response.json(livePost, { status: 201 })
        case 'GET /v1/posts/mine':
          assert.deepEqual(query, query.cursor ? { limit: '20', cursor: 'next+' } : { limit: '20' })
          return Response.json(query.cursor ? { data: [], nextCursor: null } : { data: [livePost], nextCursor: 'next+' })
        case 'POST /v1/posts/post-2/cancel':
          return Response.json({ ...livePost, id: 'post-2', status: 'cancelled' })
        case 'GET /v1/users/me':
          return Response.json({ id: profile.userId, role: 'provider', isSuspended: false })
        case 'GET /v1/offers/mine':
          assert.deepEqual(query, { page: '1', limit: '50' })
          return Response.json({ data: hasBid ? [{ ...bid, post: view }] : [], page: 1, limit: 50, total: Number(hasBid) })
        case 'POST /v1/posts/post-1/offers':
          assert.deepEqual(await request.json(), { offeredPrice: 40 })
          hasBid = true
          return Response.json(bid, { status: 201 })
        case 'GET /v1/posts/post-1/offers':
          assert.deepEqual(query, { page: '1', limit: '20', sort: 'ratingDesc' })
          return Response.json({ data: [{ ...bid, provider: { id: profile.userId, ...profile } }], page: 1, limit: 20, total: 1 })
        case 'GET /v1/providers/account-1':
          return Response.json(profile)
        case 'POST /v1/posts/post-1/offers/offer-1/accept':
          status = 'assigned'
          bid.status = 'accepted'
          return Response.json({ post: { ...view, status }, acceptedOfferId: bid.id, paymentHoldId: payment.id, heldAmount: 40 })
        case 'POST /v1/posts/post-1/depart':
          assert.equal(status, 'assigned')
          status = 'on_the_way'
          return Response.json({ ...view, status })
        case 'POST /v1/posts/post-1/start':
          assert.equal(status, 'on_the_way')
          status = 'in_progress'
          return Response.json({ ...view, status })
        case 'POST /v1/posts/post-1/complete':
          assert.equal(status, 'in_progress')
          assert.deepEqual(await request.json(), { rating: 5, privateNote: 'Private feedback' })
          status = 'completed'
          Object.assign(payment, { status: 'released', providerPayoutAmount: 36, platformFeeAmount: 4, settledAt: '2026-12-01T11:00:00Z' })
          return Response.json({ postId: post.id, status, rating: 5, paymentReleaseQueued: true, completedAt: payment.settledAt })
        case 'GET /v1/posts/post-1':
          return Response.json(view)
        case 'GET /v1/payments/mine':
          assert.deepEqual(query, { page: '1', limit: '50' })
          return Response.json({ data: [payment], page: 1, limit: 50, total: 1 })
        case 'GET /v1/payments/earnings':
          assert.deepEqual(query, { page: '1', limit: '10' })
          return Response.json({ totalEarned: 36, heldPending: 0, payouts: { data: [payment], page: 1, limit: 10, total: 1 } })
        default:
          assert.fail(`Unexpected request ${request.method} ${pathname}`)
      }
    }
  }
  async function useRole(role, id) { await login(role, id); attachGateway() }

  await useRole('client', owner)
  const input = createPostSchema.parse({ categoryId: post.category.id, description: post.description, city: post.city,
    area: post.area, exact_address: livePost.exactAddress, latitude: '0', longitude: '0', max_price: '50',
    timing_type: 'scheduled', localTime: post.scheduledAt.slice(0, -1) })
  assert.deepEqual(await createPost({ ...input, scheduled_at: post.scheduledAt }), { id: post.id })
  const first = await getMyPosts(owner, signal)
  assert.equal(first.items[0].id, post.id)
  assert.deepEqual(await getMyPosts(owner, signal, first.nextCursor), { items: [], nextCursor: null })
  await cancelOpenPost(owner, 'post-2')

  await useRole('provider', profile.userId)
  const eligibility = await getOfferEligibility(profile.userId, post.id, signal)
  assert.deepEqual(eligibility, { suspended: false, existingOffer: null })
  assert.equal((await submitProviderOffer(profile.userId, post, eligibility, { offeredPrice: '40.00' })).id, bid.id)
  assert.equal((await getOfferEligibility(profile.userId, post.id, signal)).existingOffer.id, bid.id)
  assert.equal((await fetchActiveJobs(myOffersSource, signal)).jobs.length, 0)

  await useRole('client', owner)
  const offers = await offersSource({ postId: post.id, page: 1, pageSize: 20, sort: 'avg_rating' }, signal)
  assert.equal(offers.items[0].provider.displayName, profile.fullName)
  assert.equal((await providerSource(profile.userId, signal)).id, profile.userId)
  await offerActionSource(post.id, { offerId: bid.id, action: 'accept' })
  assert.equal((await jobSource(post.id, signal)).providerContact.providerId, profile.userId)
  assert.equal((await paymentSource(signal))[0].amount, 40)

  await useRole('provider', profile.userId)
  assert.equal((await fetchActiveJobs(myOffersSource, signal)).jobs[0].clientContact.exactAddress, livePost.exactAddress)
  await jobActionSource(post.id, 'depart')
  await jobActionSource(post.id, 'start')
  await useRole('client', owner)
  const completed = await completeAndRateSource(post.id, { rating: 5, privateNote: 'Private feedback' })
  assert.equal(completed.status, 'completed')
  assert.equal(completed.providerContact, undefined)
  assert.equal((await paymentSource(signal))[0].status, 'released')

  await useRole('provider', profile.userId)
  assert.equal((await fetchActiveJobs(myOffersSource, signal)).jobs.length, 0)
  const earnings = await fetchEarnings(earningsSource, { page: 1, pageSize: 10 }, signal)
  assert.deepEqual(earnings.totals, { paidOut: 36, held: 0 })
  assert.equal(earnings.items[0].status, 'released')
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
  assert.match(profileHtml, /بلا تقييم بعد/)
  assert.match(profileHtml, /name="bio"/)
  assert.doesNotMatch(profileHtml, /name="(?:avgRating|completedJobsCount|photoUrl)"/)
  assert.match(profileHtml, /لا توجد صورة شخصية/)
  assert.match(profileHtml, /Unverified/)
  const { uploadVerificationForProfile } = await load('features/provider/profile/profile.mutations.ts')
  globalThis.fetch = async () => { throw new Error('Mock verification must not call the gateway') }
  await uploadVerificationForProfile(client, accountId, profileId, new File(['image'], 'id.png', { type: 'image/png' }), new AbortController().signal)
  assert.equal(client.getQueryData(profileOptions.queryKey).verification.verificationStatus, 'pending')
  assert.equal(client.getQueryData(ownProfileOptions(accountId, accountId).queryKey), undefined)
  assert.equal(client.getQueryData(queryKeys.providerProfile(profileId)), undefined)
  assert.equal((await client.fetchQuery(profileOptions)).verification.hasIdDocument, true)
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
