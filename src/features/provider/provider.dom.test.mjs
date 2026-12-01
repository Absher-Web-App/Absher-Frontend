import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { domHarness } from '../../test/domHarness.mjs'

test('mounted bio editor follows refreshed data and protects a draft against remote changes', async t => {
  const h = await domHarness(t)
  await h.providerLogin()
  const { ProfileEditor } = await h.load('features/provider/profile/ProfileEditor.tsx')
  const accountId = h.session.getSession().user.id
  const profile = { id: 'mock-profile-' + accountId, displayName: 'Demo', city: 'City', photoUrl: null, bio: 'Original', avgRating: null, completedJobsCount: 0 }
  await h.render(ProfileEditor, { accountId, profile })
  await h.render(ProfileEditor, { accountId, profile: { ...profile, bio: 'Refreshed' } })
  assert.equal(h.find('textarea').value, 'Refreshed')
  await h.fill('textarea', 'Unsaved draft')
  await h.render(ProfileEditor, { accountId, profile: { ...profile, bio: 'Changed elsewhere' } })
  assert.equal(h.find('textarea').value, 'Unsaved draft')
  assert.match(h.container.textContent, /Current saved bio: Changed elsewhere/)
  assert.equal(h.find('button[type="submit"]').disabled, true)
  await h.click('button[type="button"]')
  assert.equal(h.find('textarea').value, 'Changed elsewhere')
  assert.equal(h.find('button[type="submit"]').disabled, false)
})

test('feed filter submission resets pagination and browser history restores prior filters', async t => {
  const h = await domHarness(t, { path: '/provider/posts?page=2&pageSize=10' })
  await h.providerLogin()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#feed-city') && h.container.textContent.includes('Maximum price:'))
  await h.fill('#feed-city', 'Riyadh')
  await h.submit('form[aria-label="Filter open posts"]')
  await h.waitFor(() => new URLSearchParams(h.dom.window.location.search).get('city') === 'Riyadh')
  assert.equal(new URLSearchParams(h.dom.window.location.search).get('page'), '1')
  await h.act(async () => h.dom.window.history.back())
  await h.waitFor(() => new URLSearchParams(h.dom.window.location.search).get('page') === '2')
  assert.equal(h.find('#feed-city').value, '')
  await h.render(() => null)
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#feed-page-size'))
  assert.equal(h.find('#feed-page-size').value, '10')
})

test('expiry hook fires at the boundary, refetches once, and cancels its timer on unmount', async t => {
  const h = await domHarness(t)
  const { useFeedExpiry } = await h.load('features/provider/feed/useFeedExpiry.ts')
  let calls = 0
  const refetch = async () => { calls++ }
  function Clock({ expiry }) {
    const now = useFeedExpiry([{ status: 'open', timingType: 'asap', expiresAt: expiry }], refetch)
    return createElement('p', null, now >= Date.parse(expiry) ? 'expired' : 'open')
  }
  await h.render(Clock, { expiry: new Date(Date.now() + 120).toISOString() })
  await h.waitFor(() => h.container.textContent === 'expired')
  assert.equal(calls, 1)
  await h.render(Clock, { expiry: new Date(Date.now() + 120).toISOString() })
  await h.render(() => null)
  await h.act(async () => { await new Promise(resolve => setTimeout(resolve, 180)) })
  assert.equal(calls, 1)
})
