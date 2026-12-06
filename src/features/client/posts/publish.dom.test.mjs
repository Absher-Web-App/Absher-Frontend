import assert from 'node:assert/strict'
import test from 'node:test'
import { domHarness } from '../../../test/domHarness.mjs'

test('publish retries preserve the key and body, while edits and new posts rotate the key', async t => {
  const path = '/client/posts/new'
  const h = await domHarness(t, { mock: false, path })
  const category = { id: 'delivery', nameEn: 'Delivery', nameAr: '', slug: 'delivery', iconName: '', isActive: true }
  const posts = new Map()
  const requests = []
  let outcome
  let refreshes = 0
  globalThis.fetch = async (input, options) => {
    const request = new Request(input, options)
    const endpoint = new URL(request.url).pathname
    if (endpoint === '/v1/auth/refresh') {
      const claims = { sub: 'owner', role: 'client', exp: Math.floor(Date.now() / 1000) + 3600, jti: ++refreshes }
      return Response.json({ accessToken: 'header.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.signature' })
    }
    if (endpoint === '/v1/categories') return Response.json({ data: [category] })
    if (endpoint === '/v1/posts' && request.method === 'POST') {
      const key = request.headers.get('Idempotency-Key')
      const body = await request.text()
      requests.push({ key, body, token: request.headers.get('Authorization') })
      const next = outcome
      outcome = undefined
      if (next === 'reject') throw new TypeError('Connection dropped before save')
      if (next === 'unauthorized') return Response.json({}, { status: 401 })
      if (next === 'conflict') return Response.json({}, { status: 409 })
      if (posts.has(key)) return Response.json(posts.get(key))
      const post = {
        exactAddress: null, latitude: null, longitude: null, scheduledAt: null, expiresAt: null,
        ...JSON.parse(body), id: 'post-' + (posts.size + 1), clientId: 'owner', category,
        status: 'open', isExpired: false, offersCount: 0,
      }
      posts.set(key, post)
      if (next === 'lost') throw new TypeError('Connection dropped after save')
      return Response.json(post, { status: 201 })
    }
    if (endpoint === '/v1/posts/mine') return Response.json({ data: [...posts.values()], nextCursor: null })
    const post = [...posts.values()].find(item => endpoint === '/v1/posts/' + item.id)
    return post ? Response.json(post) : Response.json({}, { status: 404 })
  }

  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)

  async function fillForm(description = 'Deliver a parcel to my office') {
    await h.waitFor(() => h.find('[name=categoryId]'))
    await h.fill('[name=categoryId]', category.id)
    for (const [field, value] of Object.entries({
      description, max_price: '40', localTime: '2099-01-03T11:00', city: 'Damascus', area: 'Midan',
    })) await h.fill('[name=' + field + ']', value)
  }
  const atPost = id => h.dom.window.location.pathname === '/client/posts/' + id
  const retryReady = () => h.find('form[novalidate] button[type=submit]:enabled')
  async function returnToForm() {
    await h.act(async () => h.dom.window.history.back())
    await h.waitFor(() => h.dom.window.location.pathname === path)
    await fillForm()
  }

  await fillForm()
  outcome = 'lost'
  await h.submit()
  await h.waitFor(retryReady)
  assert.equal(posts.size, 1)
  assert.ok(h.find('[name=description]:enabled'))
  outcome = 'unauthorized'
  await h.submit()
  await h.waitFor(() => atPost('post-1'))
  assert.match(requests[0].key, /^[\da-f-]{36}$/)
  assert.equal(requests[0].key, requests[1].key)
  assert.equal(requests[0].key, requests[2].key)
  assert.equal(requests[0].body, requests[1].body)
  assert.equal(requests[0].body, requests[2].body)
  assert.notEqual(requests[1].token, requests[2].token)
  assert.equal(posts.size, 1)

  await returnToForm()
  await h.submit()
  await h.waitFor(() => atPost('post-2'))
  assert.equal(requests[0].body, requests[3].body)
  assert.notEqual(requests[0].key, requests[3].key)
  assert.equal(posts.size, 2)

  await returnToForm()
  outcome = 'reject'
  await h.submit()
  await h.waitFor(retryReady)
  await h.fill('[name=description]', 'Deliver two parcels to my office')
  outcome = 'conflict'
  await h.submit()
  await h.waitFor(() => h.find('form [role=alert] a[href="/client/posts"]'))
  assert.notEqual(requests[4].key, requests[5].key)
  assert.notEqual(requests[4].body, requests[5].body)
  assert.equal(requests.length, 6)
  await h.submit()
  await h.waitFor(() => atPost('post-3'))
  assert.notEqual(requests[5].key, requests[6].key)
  assert.equal(requests[5].body, requests[6].body)
})
