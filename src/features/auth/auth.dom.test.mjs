import assert from 'node:assert/strict'
import test from 'node:test'
import { domHarness } from '../../test/domHarness.mjs'

function adminGrant() {
  const claims = { sub: 'admin-1', role: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 }
  const accessToken = 'header.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.signature'
  return { accessToken }
}

for (const { path, ready, logout } of [
  { path: '/client/posts', ready: '#access-denied-title', logout: '.not-found-actions button' },
  { path: '/', ready: '.landing-hero-actions button', logout: '.landing-hero-actions button' },
  { path: '/login', ready: '#account-choice-title', logout: '[aria-labelledby="account-choice-title"] button' },
  { path: '/missing-page', ready: '#not-found-title', logout: '.not-found-actions button' },
]) {
  test(`a restored admin session can sign out from ${path}`, async t => {
    const h = await domHarness(t, { mock: false, path })
    const grant = adminGrant()
    const logoutRequests = []
    globalThis.fetch = async (input, options) => {
      const request = new Request(input, options)
      const endpoint = new URL(request.url).pathname
      if (endpoint === '/v1/auth/refresh') return Response.json(grant)
      if (endpoint === '/v1/categories') return Response.json({ data: [] })
      assert.equal(endpoint, '/v1/auth/logout')
      logoutRequests.push(request)
      return new Response(null, { status: 204 })
    }

    await h.session.restoreSession()
    assert.equal(h.session.getSession().user.role, 'admin')
    const { AppRouter } = await h.load('app/router/AppRouter.tsx')
    await h.render(AppRouter)
    await h.waitFor(() => h.find(ready) && h.find(logout))
    assert.equal(h.dom.window.location.pathname, path === '/client/posts' ? '/access-denied' : path)
    assert.equal(h.find('a[href="/access-denied"], a[href="/client"], a[href="/provider/posts"]'), null)
    assert.equal(logoutRequests.length, 0)

    await h.click(logout)
    await h.waitFor(() => h.session.getSession().status === 'guest')
    assert.equal(logoutRequests.length, 1)
    assert.equal(logoutRequests[0].headers.get('Authorization'), 'Bearer ' + grant.accessToken)
    if (path === '/login') await h.waitFor(() => h.find('form [name=email]:enabled'))
  })
}

test('admin credentials on the portal login form show inline guidance and revoke the issued session', async t => {
  const h = await domHarness(t, { mock: false, path: '/login' })
  const grant = adminGrant()
  const logoutRequests = []
  globalThis.fetch = async (input, options) => {
    const request = new Request(input, options)
    const endpoint = new URL(request.url).pathname
    if (endpoint === '/v1/auth/refresh') return Response.json({}, { status: 401 })
    if (endpoint === '/v1/auth/login') return Response.json(grant)
    assert.equal(endpoint, '/v1/auth/logout')
    logoutRequests.push(request)
    return new Response(null, { status: 204 })
  }

  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('form [name=email]:enabled'))
  await h.fill('[name=email]', 'admin@example.test')
  await h.fill('[name=password]', 'password1')
  await h.submit()
  await h.waitFor(() => h.find('form [role="alert"]')?.textContent.includes('لوحة تحكم الإدارة'))
  assert.equal(h.dom.window.location.pathname, '/login')
  assert.deepEqual(h.session.getSession(), { status: 'guest' })
  assert.equal(logoutRequests.length, 1)
  assert.equal(logoutRequests[0].headers.get('Authorization'), 'Bearer ' + grant.accessToken)
  assert.equal(logoutRequests[0].credentials, 'include')
})

test('guest deep link redirects, validates registration, logs in, and survives router remount', async t => {
  const h = await domHarness(t, { path: '/provider/jobs/job-1?view=details#contact' })
  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.dom.window.location.pathname === '/login' && h.find('form'))
  await h.click('a[href="/register/provider"]')
  await h.waitFor(() => h.find('[name=firstName]'))
  for (const [field, value] of Object.entries({ firstName: ' ', lastName: 'Demo', email: 'provider@example.test', phone: '939140550', city: 'City', password: 'password1' })) await h.fill('[name=' + field + ']', value)
  await h.submit()
  assert.equal(h.find('[name=firstName]').getAttribute('aria-invalid'), 'true')
  assert.equal(h.find('[name=idImage]').getAttribute('aria-invalid'), 'true')
  assert.equal(h.dom.window.location.pathname, '/register/provider')
  await h.fill('[name=firstName]', 'Provider')
  const idInput = h.find('[name=idImage]')
  Object.defineProperty(idInput, 'files', { configurable: true, value: [new h.dom.window.File(['id'], 'id.png', { type: 'image/png' })] })
  await h.act(async () => { idInput.dispatchEvent(new h.dom.window.Event('change', { bubbles: true })) })
  await h.submit()
  await h.waitFor(() => h.find('[aria-label="الرقم 1 من 6"]'))
  for (const [index, digit] of [...'123456'].entries()) await h.fill(`[aria-label="الرقم ${index + 1} من 6"]`, digit)
  await h.submit('form:not([hidden])')
  // A new provider is signed in after the code and the ID upload, and returns to the page they asked for.
  await h.waitFor(() => h.dom.window.location.pathname === '/provider/jobs/job-1')
  assert.equal(h.dom.window.location.search, '?view=details')
  assert.equal(h.dom.window.location.hash, '#contact')
  await h.render(() => null)
  await h.render(AppRouter)
  await h.waitFor(() => h.container.textContent.includes('العمل غير متاح'))
  await h.act(async () => h.session.signOut())
  await h.waitFor(() => h.dom.window.location.pathname === '/')
})

test('client sessions navigate to access denied on Provider routes', async t => {
  const h = await domHarness(t, { path: '/provider/profile' })
  await h.session.signIn({ email: 'client@example.test', password: 'password1' })
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.dom.window.location.pathname === '/access-denied')
  await h.waitFor(() => h.container.textContent.includes('لا تملك صلاحية الوصول'))
  assert.doesNotMatch(h.container.textContent, /Your provider profile/)
})

test('a client choosing provider registration stays signed in until explicitly choosing to sign out', async t => {
  const h = await domHarness(t, { path: '/register/provider' })
  await h.session.signIn({ email: 'client@example.test', password: 'password1' })
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#account-choice-title'))
  assert.equal(h.dom.window.location.pathname, '/register/provider')
  assert.equal(h.session.getSession().user.role, 'client')
  assert.equal(h.find('form'), null)
  await h.click('section[aria-labelledby="account-choice-title"] button')
  await h.waitFor(() => h.find('form [name=city]') && h.session.getSession().status === 'guest')
  assert.equal(h.dom.window.location.pathname, '/register/provider')
})

test('login intent never changes the authenticated account role', async t => {
  const h = await domHarness(t, { path: '/login?role=provider' })
  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('[name=email]'))
  await h.fill('[name=email]', 'client@example.test')
  await h.fill('[name=password]', 'password1')
  await h.submit()
  await h.waitFor(() => h.find('#account-choice-title'))
  assert.equal(h.session.getSession().user.role, 'client')
  await h.click('section[aria-labelledby="account-choice-title"] a')
  await h.waitFor(() => h.dom.window.location.pathname === '/client/home')
})

test('client registration requires city and no longer collects identity documents', async t => {
  const h = await domHarness(t, { path: '/register/client' })
  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('[name=city]'))
  assert.equal(h.find('[type=file]'), null)
  for (const [field, value] of Object.entries({ firstName: 'Client', lastName: 'Demo', email: 'client@example.test', phone: '939140550', password: 'password1' })) await h.fill('[name=' + field + ']', value)
  await h.submit()
  assert.equal(h.find('[name=city]').getAttribute('aria-invalid'), 'true')
  await h.fill('[name=city]', 'Riyadh')
  await h.submit()
  // Step two asks for the emailed code on the same page, then signs the new client in.
  await h.waitFor(() => h.find('[aria-label="الرقم 1 من 6"]'))
  assert.equal(h.dom.window.location.pathname, '/register/client')
  assert.equal(h.find('form[hidden]')?.querySelector('[name=city]').value, 'Riyadh')
  assert.equal(h.session.getSession().status, 'guest')
  for (const [index, digit] of [...'123456'].entries()) await h.fill(`[aria-label="الرقم ${index + 1} من 6"]`, digit)
  await h.submit('form:not([hidden])')
  await h.waitFor(() => h.session.getSession().status === 'authenticated')
  assert.equal(h.session.getSession().user.role, 'client')
  await h.waitFor(() => h.dom.window.location.pathname.startsWith('/client'))
})

test('the emailed code step reports wrong codes, honors the resend cooldown, and returns to the details', async t => {
  const h = await domHarness(t, { mock: false, path: '/register/client' })
  const calls = []
  let verifyStatus = 401
  globalThis.fetch = async request => {
    const pathname = new URL(request.url).pathname.replace(/^.*\/v1/, '')
    calls.push(pathname)
    if (pathname === '/auth/refresh') return Response.json({}, { status: 401 })
    if (pathname === '/auth/register/client') return Response.json({ email: 'client@example.test', expiresInSeconds: 600, resendCooldownSeconds: 1 }, { status: 202 })
    if (pathname === '/auth/register/resend') return Response.json({ error: { code: 'TOO_MANY_REQUESTS', retryAfterSeconds: 30 } }, { status: 429, headers: { 'Retry-After': '30' } })
    if (pathname === '/auth/register/verify') return Response.json({}, { status: verifyStatus })
    return new Response(null, { status: 204 })
  }
  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('[name=city]'))
  for (const [field, value] of Object.entries({ firstName: 'Client', lastName: 'Demo', email: 'Client@Example.test', phone: '939140550', city: 'Riyadh', password: 'password1' })) await h.fill('[name=' + field + ']', value)
  await h.submit()
  await h.waitFor(() => h.find('[aria-label="الرقم 1 من 6"]'))
  assert.match(h.container.textContent, /client@example\.test/)
  assert.equal(h.find('.auth-link-button').disabled, true)
  for (const [index, digit] of [...'000000'].entries()) await h.fill(`[aria-label="الرقم ${index + 1} من 6"]`, digit)
  await h.submit('form:not([hidden])')
  await h.waitFor(() => /بعد 5 محاولات خاطئة/.test(h.container.textContent))
  assert.equal(h.session.getSession().status, 'guest')
  // The server cooldown (1s) gates the first resend; a 429 restarts the countdown from Retry-After.
  await h.waitFor(() => !h.find('.auth-link-button').disabled)
  await h.click('.auth-link-button')
  await h.waitFor(() => /\(30/.test(h.find('.auth-countdown')?.textContent ?? ''))
  assert.equal(calls.filter(path => path === '/auth/register/resend').length, 1)
  // "Edit details" brings back the filled form.
  const edit = [...h.container.querySelectorAll('button')].find(button => button.textContent === 'تعديل البيانات')
  await h.act(async () => edit.click())
  await h.waitFor(() => !h.find('form[hidden]'))
  assert.equal(h.find('[name=email]').value, 'Client@Example.test')
  assert.equal(h.find('[aria-label="الرقم 1 من 6"]'), null)
})

test('registration prevents double submission and honors Retry-After even after an error reset', async t => {
  const h = await domHarness(t, { mock: false, path: '/register/provider' })
  globalThis.fetch = async () => Response.json({}, { status: 401 })
  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('[name=firstName]'))
  for (const [field, value] of Object.entries({ firstName: 'Provider', lastName: 'Demo', email: 'provider@example.test', phone: '939140550', city: 'City', password: 'password1' })) await h.fill('[name=' + field + ']', value)
  await h.submit()
  assert.match(h.find('form').textContent, /أرفق صورة الهوية/)
  const idInput = h.find('[name=idImage]')
  Object.defineProperty(idInput, 'files', { configurable: true, value: [new h.dom.window.File(['id'], 'id.png', { type: 'image/png' })] })
  await h.act(async () => { idInput.dispatchEvent(new h.dom.window.Event('change', { bubbles: true })) })
  let requests = 0, finish
  globalThis.fetch = () => { requests++; return new Promise(resolve => { finish = resolve }) }
  await h.submit()
  await h.submit()
  assert.equal(requests, 1)
  assert.equal(h.find('fieldset').disabled, true)
  await h.act(async () => finish(Response.json({}, { status: 429, headers: { 'Retry-After': '1' } })))
  await h.waitFor(() => h.find('form p[role=status]'))
  await h.submit()
  assert.equal(requests, 1)
  await h.waitFor(() => !h.find('fieldset').disabled)
  // Registration, then the emailed code, then the ID upload with the new access token. Only then does the session start.
  const claims = { sub: 'provider-1', role: 'provider', exp: Math.floor(Date.now() / 1000) + 3600 }
  const accessToken = `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`
  const calls = []
  globalThis.fetch = async request => {
    requests++
    const { pathname } = new URL(request.url)
    calls.push(pathname)
    if (pathname.endsWith('/auth/register/provider')) return Response.json({ email: 'provider@example.test', expiresInSeconds: 600, resendCooldownSeconds: 60 }, { status: 202 })
    if (pathname.endsWith('/auth/register/verify')) {
      assert.equal(request.credentials, 'include')
      assert.deepEqual(await request.json(), { email: 'provider@example.test', code: '482910' })
      return Response.json({ accessToken, expiresIn: 900, user: { id: 'provider-1', role: 'provider' } }, { status: 201 })
    }
    if (pathname.endsWith('/providers/me/verification')) {
      assert.equal(request.headers.get('Authorization'), 'Bearer ' + accessToken)
      assert.equal(h.session.getSession().status, 'guest')
      return Response.json({})
    }
    return new Response(null, { status: 204 })
  }
  await h.submit()
  await h.waitFor(() => h.find('[aria-label="الرقم 1 من 6"]'))
  assert.equal(h.session.getSession().status, 'guest')
  for (const [index, digit] of [...'482910'].entries()) await h.fill(`[aria-label="الرقم ${index + 1} من 6"]`, digit)
  await h.submit('form:not([hidden])')
  await h.waitFor(() => h.session.getSession().status === 'authenticated')
  await h.waitFor(() => h.dom.window.location.pathname.startsWith('/provider'))
  assert.deepEqual(calls.map(path => path.replace(/^.*\/v1/, '')).slice(0, 3), ['/auth/register/provider', '/auth/register/verify', '/providers/me/verification'])
})

test('a failed ID upload keeps the new provider signed out and retries without registering again', async t => {
  const h = await domHarness(t, { mock: false, path: '/register/provider' })
  globalThis.fetch = async () => Response.json({}, { status: 401 })
  await h.session.restoreSession()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('[name=firstName]'))
  for (const [field, value] of Object.entries({ firstName: 'Provider', lastName: 'Demo', email: 'provider@example.test', phone: '939140550', city: 'City', password: 'password1' })) await h.fill('[name=' + field + ']', value)
  const idInput = h.find('[name=idImage]')
  Object.defineProperty(idInput, 'files', { configurable: true, value: [new h.dom.window.File(['id'], 'id.png', { type: 'image/png' })] })
  await h.act(async () => { idInput.dispatchEvent(new h.dom.window.Event('change', { bubbles: true })) })
  const claims = { sub: 'provider-1', role: 'provider', exp: Math.floor(Date.now() / 1000) + 3600 }
  const accessToken = `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`
  const calls = []
  let uploadStatus = 503
  globalThis.fetch = async request => {
    const pathname = new URL(request.url).pathname.replace(/^.*\/v1/, '')
    calls.push(pathname)
    if (pathname === '/auth/register/provider') return Response.json({ email: 'provider@example.test', expiresInSeconds: 600, resendCooldownSeconds: 60 }, { status: 202 })
    if (pathname === '/auth/login' || pathname === '/auth/register/verify') return Response.json({ accessToken })
    if (pathname === '/providers/me/verification') return Response.json({}, { status: uploadStatus })
    return new Response(null, { status: 204 })
  }
  await h.submit()
  await h.waitFor(() => h.find('[aria-label="الرقم 1 من 6"]'))
  for (const [index, digit] of [...'123456'].entries()) await h.fill(`[aria-label="الرقم ${index + 1} من 6"]`, digit)
  await h.submit('form:not([hidden])')
  await h.waitFor(() => /تعذّر رفع صورة الهوية/.test(h.container.textContent))
  assert.equal(h.find('[aria-label="الرقم 1 من 6"]'), null)
  assert.equal(h.session.getSession().status, 'guest')
  assert.ok(calls.includes('/auth/logout'))
  assert.equal(h.find('[name=email]').closest('fieldset').disabled, true)
  uploadStatus = 200
  calls.length = 0
  await h.submit()
  await h.waitFor(() => h.session.getSession().status === 'authenticated')
  assert.deepEqual(calls.slice(0, 2), ['/auth/login', '/providers/me/verification'])
})

test('signing out leads home, and "اطلب خدمة" afterwards asks the guest to log in', async t => {
  const h = await domHarness(t, { path: '/client' })
  await h.session.signIn({ email: 'client@example.test', password: 'password1' })
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(AppRouter)
  await h.waitFor(() => h.find('#client-requests-title'))
  await h.act(async () => h.session.signOut())
  await h.waitFor(() => h.dom.window.location.pathname === '/')
  await h.waitFor(() => h.find('a[href="/client/posts/new"]'))
  await h.click('a[href="/client/posts/new"]')
  await h.waitFor(() => h.dom.window.location.pathname === '/login')
})
