import assert from 'node:assert/strict'
import test from 'node:test'
import { createOfferSchema } from './offer.schema.ts'
import { offerBlockReason } from './offer.rules.ts'
import { parseOfferEligibility, parseProviderOffer } from './offers.types.ts'
import { createProviderDatabase } from '../../../mocks/provider/database.ts'
import { domHarness } from '../../../test/domHarness.mjs'

const post = { id: 'post', status: 'open', timingType: 'asap', expiresAt: '2099-01-01T10:00:00Z' }
const eligibility = { suspended: false, existingOffer: null }

test('offer amounts enforce positive numeric(12,2) precision and exact budget boundaries', () => {
  const schema = createOfferSchema('50.01')
  for (const offeredPrice of ['', '0', '-1', '50.02', '1.001', '1e1', '10000000000', null]) assert.equal(schema.safeParse({ offeredPrice }).success, false)
  assert.deepEqual(schema.parse({ offeredPrice: '50.01', note: 'ignored', role: 'provider' }), { offeredPrice: '50.01' })
  assert.deepEqual(schema.parse({ offeredPrice: '0.01' }), { offeredPrice: '0.01' })
})

test('eligibility blocks suspension, active/cancelled offers, closed posts and exact expiry', () => {
  assert.equal(offerBlockReason(post, eligibility), null)
  assert.ok(offerBlockReason(post, { ...eligibility, suspended: true }))
  for (const status of ['pending', 'accepted', 'cancelled']) assert.ok(offerBlockReason(post, { ...eligibility, existingOffer: { status } }))
  assert.equal(offerBlockReason(post, { ...eligibility, existingOffer: { status: 'rejected' } }), null)
  for (const status of ['assigned', 'on_the_way', 'in_progress', 'completed', 'cancelled']) assert.ok(offerBlockReason({ ...post, status }, eligibility))
  assert.ok(offerBlockReason(post, eligibility, Date.parse(post.expiresAt)))
  assert.throws(() => parseOfferEligibility({ suspended: null, existingOffer: null }, post.id))
})

test('mock server atomically rejects concurrent duplicate offers and increments count once', async () => {
  const db = createProviderDatabase('profile')
  const signal = new AbortController().signal
  const before = await db.getPost('open-post-1', signal)
  const results = await Promise.allSettled([db.submitOffer(before.id, { offeredPrice: '20' }), db.submitOffer(before.id, { offeredPrice: '20' })])
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
  assert.equal(results.find(result => result.status === 'rejected').reason.details.status, 409)
  assert.equal((await db.getPost(before.id, signal)).offersCount, before.offersCount + 1)
  const offer = results.find(result => result.status === 'fulfilled').value
  const clean = parseProviderOffer({ ...offer, phone: 'secret', post: { ...offer.post, exactAddress: 'secret' } }, before.id)
  assert.doesNotMatch(JSON.stringify(clean), /secret/)
  assert.equal((await db.getOfferEligibility(before.id, signal)).existingOffer.status, 'pending')
  db.dispose()
})

test('offer form rejects invalid price, suppresses duplicate submit, and refreshes detail/eligibility', async t => {
  const h = await domHarness(t, { path: '/provider/posts/open-post-1' })
  await h.providerLogin()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#offer-price') && !h.find('form[aria-label="سعر العرض"] fieldset').disabled)
  await h.fill('#offer-price', '9999')
  await h.submit('form[aria-label="سعر العرض"]')
  assert.match(h.container.textContent, /لا يمكن أن يتجاوز عرضك/)
  await h.fill('#offer-price', '25.00')
  await h.submit('form[aria-label="سعر العرض"]')
  await h.submit('form[aria-label="سعر العرض"]')
  await h.waitFor(() => h.container.textContent.includes('تم إرسال العرض.'))
  assert.match(h.container.textContent, /25.00 — بانتظار رد العميل/)
  assert.match(h.container.textContent, /1 عرض/)
  assert.equal(h.find('#offer-price'), null)
  const accountId = h.session.getSession().user.id
  const { getProviderDatabase } = await h.load('mocks/provider/runtime.ts')
  assert.equal((await getProviderDatabase(accountId).getPost('open-post-1', new AbortController().signal)).offersCount, 1)
})
