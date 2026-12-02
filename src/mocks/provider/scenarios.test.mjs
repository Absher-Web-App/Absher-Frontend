import assert from 'node:assert/strict'
import test from 'node:test'
import { createProviderDatabase } from './database.ts'
import { feedFiltersSchema } from '../../features/provider/feed/feedFilters.schema.ts'
import { domHarness } from '../../test/domHarness.mjs'

test('Provider fixtures cover empty feed, expired posts, read failures, suspension and offer history', async () => {
  const db = createProviderDatabase('profile')
  const signal = new AbortController().signal
  const filters = feedFiltersSchema.parse({})
  db.setScenario('empty')
  assert.equal((await db.getPosts(filters, signal)).total, 0)
  db.setScenario('expired')
  assert.equal((await db.getPosts(filters, signal)).items.some(post => post.id === 'open-post-1'), false)
  await assert.rejects(db.submitOffer('open-post-1', { offeredPrice: '20' }), error => error.details.status === 409)
  for (const [scenario, read] of [['feedError', () => db.getPosts(filters, signal)], ['profileError', () => db.getProfile(signal)], ['detailError', () => db.getPost('open-post-1', signal)]]) {
    db.setScenario(scenario)
    await assert.rejects(read(), error => error.details.status === 503)
  }
  for (const [scenario, status] of [['suspended', 403], ['duplicate', 409], ['cancelled', 409]]) {
    db.setScenario(scenario)
    await assert.rejects(db.submitOffer('open-post-1', { offeredPrice: '20' }), error => error.details.status === status)
  }
  db.setScenario('rejected')
  assert.equal((await db.submitOffer('open-post-1', { offeredPrice: '20' })).status, 'pending')
  db.dispose()
})

test('offer UI reconciles 403, 409 and an uncertain successful submission without replay', async t => {
  const h = await domHarness(t, { path: '/provider/posts/open-post-1' })
  await h.providerLogin()
  const accountId = h.session.getSession().user.id
  const { getProviderDatabase } = await h.load('mocks/provider/runtime.ts')
  const db = getProviderDatabase(accountId)
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  for (const [scenario, expected] of [['suspendOnSubmit', 'do not have permission'], ['conflict', 'post or your offer changed'], ['lostResponse', 'Submission could not be confirmed']]) {
    await h.render(() => null)
    h.client.clear()
    db.setScenario(scenario)
    let writes = 0
    const original = db.submitOffer
    db.submitOffer = async (...args) => { writes++; return original(...args) }
    await h.render(AppRouter)
    await h.waitFor(() => h.find('#offer-price') && !h.find('form[aria-label="Offer price"] fieldset').disabled)
    h.client.setQueryData(['provider', 'account', accountId, 'offers', { page: 1 }], [])
    h.client.setQueryData(['provider', 'account', accountId, 'offers', { page: 2 }], [])
    await h.fill('#offer-price', '25')
    await h.submit('form[aria-label="Offer price"]')
    await h.waitFor(() => h.container.textContent.includes(expected))
    assert.equal(writes, 1)
    assert.equal(h.find('#offer-price'), null)
    for (const page of [1, 2]) assert.equal(h.client.getQueryState(['provider', 'account', accountId, 'offers', { page }]).isInvalidated, true)
    if (scenario === 'lostResponse') {
      assert.match(h.container.textContent, /25.00 — pending/)
      assert.equal((await db.getPost('open-post-1', new AbortController().signal)).offersCount, 1)
      const button = [...h.container.querySelectorAll('button')].find(item => item.textContent === 'Check submission status')
      await h.act(async () => button.click())
      await h.waitFor(() => !h.container.textContent.includes('Submission could not be confirmed'))
      assert.equal(writes, 1)
    }
    db.submitOffer = original
  }
})

test('development controls display profile failure and recover; rate limit blocks immediate resubmission', async t => {
  const h = await domHarness(t, { path: '/provider/profile' })
  await h.providerLogin()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#provider-bio') && h.find('#provider-scenario'))
  await h.fill('#provider-scenario', 'profileError')
  await h.waitFor(() => h.container.textContent.includes('Could not load this information'))
  assert.equal(h.find('#provider-bio'), null)
  await h.fill('#provider-scenario', 'normal')
  await h.waitFor(() => h.find('#provider-bio'))
  await h.render(() => null)
  h.dom.window.history.replaceState(null, '', '/provider/posts/open-post-1')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#offer-price'))
  await h.fill('#provider-scenario', 'rateLimit')
  await h.waitFor(() => h.find('#offer-price') && !h.find('form[aria-label="Offer price"] fieldset').disabled && !h.find('#provider-scenario').disabled)
  await h.fill('#offer-price', '25')
  await h.submit('form[aria-label="Offer price"]')
  await h.waitFor(() => h.container.textContent.includes('Try again in'))
  assert.equal(h.find('form[aria-label="Offer price"] fieldset').disabled, true)
  await h.waitFor(() => !h.find('form[aria-label="Offer price"] fieldset').disabled)
  await h.submit('form[aria-label="Offer price"]')
  await h.waitFor(() => h.container.textContent.includes('Offer submitted.'))
})

test('one submitted Provider offer drives the feed, job, and settlement fixtures', async t => {
  const h = await domHarness(t)
  await h.providerLogin()
  const accountId = h.session.getSession().user.id
  const { getProviderDatabase } = await h.load('mocks/provider/runtime.ts')
  const db = getProviderDatabase(accountId)
  const signal = new AbortController().signal
  const params = { page: 1, pageSize: 20 }
  const bid = await db.submitOffer('open-post-1', { offeredPrice: '25.01' })
  assert.equal((await db.fetchOffers(params, signal)).items[0].id, bid.id)
  assert.equal((await db.fetchOffers(params, signal)).items[0].clientContact, null)
  assert.equal(db.simulateAcceptance(), true)
  assert.equal((await db.getPost(bid.postId, signal)).status, 'assigned')
  assert.equal((await db.fetchEarnings(params, signal)).items.find(row => row.offerId === bid.id).status, 'held')
  await db.performJobAction(bid.postId, 'depart')
  await db.performJobAction(bid.postId, 'start')
  assert.equal(db.simulateClientCancel(bid.postId), 'locked')
  assert.equal(db.simulateClientComplete(bid.postId), true)
  const finished = (await db.fetchOffers(params, signal)).items.find(row => row.id === bid.id)
  assert.equal(finished.post.status, 'completed')
  assert.equal(finished.clientContact, null)
  assert.equal(db.settleQueuedReleases(), 1)
  assert.equal((await db.fetchEarnings(params, signal)).items.find(row => row.offerId === bid.id).status, 'released')
})

test('logout during an offer write cannot mutate the next session, including the same account', async t => {
  const h = await domHarness(t)
  await h.providerLogin()
  const accountId = h.session.getSession().user.id
  const api = await h.load('features/provider/offers/submit-offer.api.ts')
  const { getProviderDatabase } = await h.load('mocks/provider/runtime.ts')
  const db = getProviderDatabase(accountId)
  const signal = new AbortController().signal
  const post = await db.getPost('open-post-1', signal)
  const eligibility = await api.getOfferEligibility(accountId, post.id, signal)
  const write = api.submitProviderOffer(accountId, post, eligibility, { offeredPrice: '25' })
  const rejected = assert.rejects(write, { name: 'AbortError' })
  await h.act(async () => h.session.signOut())
  await h.providerLogin()
  await rejected
  assert.equal((await getProviderDatabase(accountId).getPost(post.id, signal)).offersCount, 0)
})
