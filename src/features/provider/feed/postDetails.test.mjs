import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePublicPost } from './feed.types.ts'
import { createProviderDatabase } from '../../../mocks/provider/database.ts'
import { domHarness } from '../../../test/domHarness.mjs'

test('public detail validates identity and strips private fields even for an assigned post', async () => {
  const db = createProviderDatabase('profile')
  const post = await db.getPost('assigned-post', new AbortController().signal)
  const clean = parsePublicPost({ ...post, phone: 'secret', exactAddress: 'secret', latitude: 0, longitude: 0,
    clientId: 'secret', client: { phone: 'secret' }, adminNotes: 'secret' }, post.id)
  assert.deepEqual(clean, post)
  assert.throws(() => parsePublicPost(post, 'another-id'))
  await assert.rejects(db.getPost('missing', new AbortController().signal), error => error.details.status === 404)
  db.dispose()
})

test('direct detail URL loads without navigation state, reloads, and handles missing/expired posts', async t => {
  const h = await domHarness(t, { path: '/provider/posts/open-post-1' })
  await h.providerLogin()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.container.textContent.includes('السعر الأقصى:'))
  assert.match(h.container.textContent, /دمشق/)
  assert.doesNotMatch(h.container.textContent, /secret|exactAddress|latitude|longitude/)
  await h.render(() => null)
  h.dom.window.history.replaceState(null, '', '/provider/posts/expired-post')
  await h.render(AppRouter)
  await h.waitFor(() => h.container.textContent.includes('لم يعد هذا الطلب يستقبل عروضًا'))
  await h.render(() => null)
  h.dom.window.history.replaceState(null, '', '/provider/posts/missing')
  await h.render(AppRouter)
  await h.waitFor(() => h.container.textContent.includes('لم تعد هذه المعلومات متاحة'))
})

test('live provider detail uses the gateway and strips private fields', async t => {
  const h = await domHarness(t, { mock: false })
  globalThis.fetch = async () => Response.json({ accessToken: `head.${Buffer.from(JSON.stringify({ sub: 'provider', role: 'provider', exp: Math.floor(Date.now()/1000)+3600 })).toString('base64url')}.signature` })
  await h.session.signIn({ email: 'demo@example.test', password: 'password' })
  const { getPublicPost, validPostId } = await h.load('features/provider/feed/postDetails.api.ts')
  const db = createProviderDatabase('profile')
  t.after(() => db.dispose())
  const signal = new AbortController().signal
  const post = await db.getPost('assigned-post', signal)
  globalThis.fetch = request => {
    assert.equal(new URL(request.url).pathname, '/v1/posts/assigned-post')
    assert.match(request.headers.get('Authorization'), /^Bearer /)
    return Response.json({ ...post, exactAddress: 'secret', counterpartyPhone: 'secret', clientId: 'secret' })
  }
  assert.deepEqual(await getPublicPost('provider', 'assigned-post', signal), post)
  for (const id of ['', '.', '..', ' a ', '/post', 'a\\b']) assert.equal(validPostId(id), false)
})
