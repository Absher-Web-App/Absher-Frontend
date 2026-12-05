import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { MemoryRouter } from 'react-router'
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
  assert.match(h.container.textContent, /النبذة المحفوظة حاليًا: Changed elsewhere/)
  assert.equal(h.find('button[type="submit"]').disabled, true)
  await h.click('button[type="button"]')
  assert.equal(h.find('textarea').value, 'Changed elsewhere')
  assert.equal(h.find('button[type="submit"]').disabled, false)
})

async function chooseVerificationFile(h, file) {
  const input = h.find('#verification-photo')
  Object.defineProperty(input, 'files', { configurable: true, value: file ? [file] : [] })
  await h.act(async () => input.dispatchEvent(new h.dom.window.Event('change', { bubbles: true })))
}

test('verification renders all four statuses with the appropriate upload controls', async t => {
  const h = await domHarness(t)
  const { VerificationUpload } = await h.load('features/provider/profile/VerificationUpload.tsx')
  const render = (verificationStatus, hasIdDocument = false, verificationRejectionReason = null) =>
    h.render(VerificationUpload, { accountId: 'account-1', profileId: 'account-1',
      verification: { verificationStatus, hasIdDocument, verificationRejectionReason } })

  await render('unverified')
  assert.match(h.container.textContent, /Unverified.*before submitting offers/)
  assert.equal(h.find('label[for="verification-photo"]').textContent, 'ID photo')
  assert.equal(h.find('#verification-photo').accept, 'image/jpeg,image/png,image/webp')

  await render('pending', true)
  assert.match(h.container.textContent, /Pending review.*ID photo is on file/)
  assert.equal(h.find('button[type="submit"]').textContent, 'Replace photo')

  await render('rejected', true, 'Photo is blurred')
  assert.match(h.container.textContent, /Rejected.*Rejection reason.*Photo is blurred/)
  assert.ok(h.find('form'))

  await render('verified', true)
  assert.match(h.container.textContent, /Verified/)
  assert.equal(h.find('form'), null)
})

test('mock verification validates, prevents duplicate uploads and releases local previews', async t => {
  const h = await domHarness(t, { path: '/provider/profile' })
  await h.providerLogin()
  const { ProviderProfilePage } = await h.load('pages/provider/ProviderProfilePage.tsx')
  const { getProviderDatabase } = await h.load('mocks/provider/runtime.ts')
  const upload = t.mock.method(getProviderDatabase(h.session.getSession().user.id), 'submitVerification')
  const created = []
  const revoked = []
  t.mock.method(URL, 'createObjectURL', file => {
    const url = 'blob:local/' + file.name
    created.push(url)
    return url
  })
  t.mock.method(URL, 'revokeObjectURL', url => revoked.push(url))
  await h.render(() => createElement(MemoryRouter, null, createElement(ProviderProfilePage)))
  const form = 'section.verification-card form'
  await h.waitFor(() => h.find(form))

  await h.submit(form)
  assert.match(h.find('#verification-error').textContent, /Choose an ID photo/)
  await chooseVerificationFile(h, new File(['id'], 'id.svg', { type: 'image/svg+xml' }))
  assert.match(h.find('#verification-error').textContent, /JPEG, PNG, or WebP/)
  await chooseVerificationFile(h, new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }))
  assert.match(h.find('#verification-error').textContent, /up to 5 MB/)
  assert.deepEqual(created, [])

  await chooseVerificationFile(h, new File(['id'], 'old.png', { type: 'image/png' }))
  await chooseVerificationFile(h, new File(['image'], 'id.webp', { type: 'image/webp' }))
  assert.match(h.container.textContent, /id\.webp \(5 bytes\)/)
  assert.equal(h.find('.verification-selection img').getAttribute('src'), 'blob:local/id.webp')
  assert.deepEqual(revoked, ['blob:local/old.png'])

  const reset = t.mock.method(h.find(form), 'reset')
  await h.act(async () => {
    h.find(form).requestSubmit()
    h.find(form).requestSubmit()
  })
  assert.equal(h.find(form + ' button').textContent, 'Uploading…')
  assert.equal(h.find(form + ' button').disabled, true)
  await h.waitFor(() => /Pending review/.test(h.container.textContent) &&
    h.container.textContent.includes('ID photo submitted for review.'))
  assert.equal(upload.mock.callCount(), 1)
  assert.equal(reset.mock.callCount(), 1)
  assert.equal(h.find('.verification-selection'), null)
  assert.deepEqual(revoked, ['blob:local/old.png', 'blob:local/id.webp'])
  assert.deepEqual(h.client.getMutationCache().getAll(), [])

  await chooseVerificationFile(h, new File(['image'], 'replacement.jpg', { type: 'image/jpeg' }))
  await h.render(() => null)
  assert.deepEqual(revoked, created)
})

test('live verification displays upload errors and reconciles an already-verified profile', async t => {
  const nativeFormData = globalThis.FormData
  const h = await domHarness(t, { mock: false, path: '/provider/profile' })
  globalThis.FormData = nativeFormData
  const accountId = 'account-1'
  const token = `head.${Buffer.from(JSON.stringify({ sub: accountId, role: 'provider', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.signature`
  const profile = { userId: accountId, fullName: 'Demo provider', city: 'City', avatarUrl: null, bio: null,
    verificationStatus: 'unverified', hasIdDocument: false, verificationRejectionReason: null, avgRating: 4.8, completedJobsCount: 12 }
  let outcome
  let writes = 0
  globalThis.fetch = async request => {
    const path = new URL(request.url).pathname
    if (path === '/v1/auth/login' || path === '/v1/auth/refresh') return Response.json({ accessToken: token })
    if (path === '/v1/providers/me') {
      return Response.json(outcome === 409 ? { ...profile, verificationStatus: 'verified', hasIdDocument: true } : profile)
    }
    assert.equal(path, '/v1/providers/me/verification')
    writes++
    if (outcome === 'network') throw new TypeError('Network unavailable')
    if (outcome === 'timeout') return new Promise(() => {})
    return Response.json({ error: { code: 'TEST', message: 'Rejected', details: null } }, { status: outcome })
  }
  await h.session.signIn({ email: 'demo@example.test', password: 'password' })
  const { ProviderProfilePage } = await h.load('pages/provider/ProviderProfilePage.tsx')
  const { ownProfileKey } = await h.load('features/provider/profile/profile.queries.ts')
  const key = ownProfileKey(accountId, accountId)
  await h.render(() => createElement(MemoryRouter, null, createElement(ProviderProfilePage)))
  const form = 'section.verification-card form'
  await h.waitFor(() => h.find(form))
  const before = h.client.getQueryData(key)
  await chooseVerificationFile(h, new File(['image'], 'id.png', { type: 'image/png' }))

  for (const [failure, message] of [
    [400, /valid JPEG/], [401, /could not authorize/], [403, /do not have permission/],
    [404, /could not be found/], [413, /up to 5 MB/], ['network', /Could not reach the server/],
  ]) {
    outcome = failure
    const initialWrites = writes
    await h.submit(form)
    await h.waitFor(() => message.test(h.find('#verification-error').textContent))
    assert.equal(writes, initialWrites + 1)
    assert.equal(h.client.getQueryData(key), before)
  }

  outcome = 'timeout'
  t.mock.timers.enable({ apis: ['setTimeout'] })
  try {
    await h.submit(form)
    await h.act(async () => t.mock.timers.tick(15_000))
    assert.match(h.find('#verification-error').textContent, /upload timed out/)
    assert.equal(h.client.getQueryData(key), before)
  } finally {
    t.mock.timers.reset()
  }

  outcome = 409
  await h.submit(form)
  await h.waitFor(() => h.find('#verification-error').textContent.includes('already been verified'))
  assert.match(h.container.textContent, /Verified/)
  assert.equal(h.find(form), null)
  const current = h.client.getQueryData(key)
  assert.equal(current.avgRating, before.avgRating)
  assert.equal(current.completedJobsCount, before.completedJobsCount)
  assert.equal(current.verification.verificationStatus, 'verified')
})

test('feed filter submission resets pagination and browser history restores prior filters', async t => {
  const h = await domHarness(t, { path: '/provider/posts?page=2&pageSize=2' })
  await h.providerLogin()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#feed-city') && h.find(".client-request-price"))
  await h.fill('#feed-city', 'Riyadh')
  await h.submit('form[aria-label="تصفية الطلبات المفتوحة"]')
  await h.waitFor(() => new URLSearchParams(h.dom.window.location.search).get('city') === 'Riyadh')
  assert.equal(new URLSearchParams(h.dom.window.location.search).get('page'), '1')
  await h.act(async () => h.dom.window.history.back())
  await h.waitFor(() => new URLSearchParams(h.dom.window.location.search).get('page') === '2')
  assert.equal(h.find('#feed-city').value, '')
  await h.render(() => null)
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#feed-page-size'))
  assert.equal(h.find('#feed-page-size').value, '2')
})

test('live feed navigates using returned cursors and resets on filter changes', async t => {
  const h = await domHarness(t, { mock: false, path: '/provider/posts?pageSize=1' })
  const cursor = 'second+page='
  const post = { category: { id: 'category-1', nameEn: 'Delivery' }, description: 'First request',
    city: 'Riyadh', area: 'Central', maxPrice: 40, timingType: 'scheduled', expiresAt: null,
    scheduledAt: '2099-01-01T10:00:00Z', status: 'open', isExpired: false, offersCount: 0 }
  globalThis.fetch = request => {
    const url = new URL(request.url)
    if (url.pathname === '/v1/auth/login') {
      const claims = { sub: 'provider', role: 'provider', exp: Math.floor(Date.now() / 1000) + 3600 }
      return Response.json({ accessToken: `head.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature` })
    }
    if (url.pathname === '/v1/categories') return Response.json({ data: [] })
    assert.equal(url.pathname, '/v1/posts')
    assert.equal(url.searchParams.get('limit'), '1')
    assert.equal(url.searchParams.has('page'), false)
    assert.equal(url.searchParams.has('pageSize'), false)
    const next = url.searchParams.get('cursor')
    if (next === cursor) {
      return Response.json({ data: [{ ...post, id: 'post-2', description: 'Second request' }], nextCursor: null })
    }
    assert.equal(next, null)
    return Response.json({ data: [{ ...post, id: 'post-1' }], nextCursor: cursor })
  }
  await h.session.signIn({ email: 'demo@example.test', password: 'password' })
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.container.textContent.includes('First request'))
  assert.equal(h.find('#feed-area'), null)
  await h.click('nav[aria-label="صفحات الطلبات"] button:nth-of-type(2)')
  await h.waitFor(() => h.container.textContent.includes('Second request'))
  assert.equal(new URLSearchParams(h.dom.window.location.search).get('cursor'), cursor)
  assert.equal(h.find('nav[aria-label="صفحات الطلبات"] button:nth-of-type(2)').disabled, true)
  await h.click('nav[aria-label="صفحات الطلبات"] button:nth-of-type(1)')
  await h.waitFor(() => h.container.textContent.includes('First request') &&
    h.find('nav[aria-label="صفحات الطلبات"] button:nth-of-type(2)')?.disabled === false)
  await h.click('nav[aria-label="صفحات الطلبات"] button:nth-of-type(2)')
  await h.waitFor(() => h.container.textContent.includes('Second request'))
  await h.fill('#feed-city', 'Riyadh')
  await h.submit('form[aria-label="تصفية الطلبات المفتوحة"]')
  await h.waitFor(() => h.container.textContent.includes('First request'))
  const updatedSearch = new URLSearchParams(h.dom.window.location.search)
  assert.equal(updatedSearch.get('city'), 'Riyadh')
  assert.equal(updatedSearch.has('cursor'), false)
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
