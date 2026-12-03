import { expect, test } from '@playwright/test'

const user = {
  id: 'admin-fixture', role: 'admin', fullName: 'Admin Fixture', email: 'admin@example.test',
  phone: '+963111111111', city: 'دمشق', isSuspended: false, createdAt: '2026-11-25T10:00:00Z',
}

const provider = {
  userId: 'provider-fixture', fullName: 'ليلى Example', city: 'دمشق', verificationStatus: 'pending',
  email: 'provider@example.test', phone: '+963222222222', bio: 'ملف تجريبي للعرض',
  hasIdDocument: true, submissionId: 'upload-1',
  submittedAt: '2026-11-25T10:00:00Z', updatedAt: '2026-11-25T10:00:00Z',
}

const image = {
  contentType: 'image/svg+xml',
  body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160"><rect width="320" height="160" fill="teal"/></svg>',
}
const invalid = (status, message, details = []) => ({ status, json: { error: { code: 'TEST', message, details } } })

async function gateway(page, options = {}) {
  const state = { row: { ...provider }, calls: [], overviewFailure: false, ...options }
  await page.route('**/v1/**', async (route) => {
    const request = route.request()
    const { pathname, searchParams } = new URL(request.url())
    const method = request.method()
    const call = { pathname, method, params: Object.fromEntries(searchParams), body: request.postDataJSON() }
    state.calls.push(call)
    const result = await state.override?.(call)
    if (result === 'abort') return route.abort('failed')
    if (result) return route.fulfill(result)

    if (pathname === '/v1/auth/refresh') {
      return route.fulfill({ json: { accessToken: 'test-token', expiresIn: 3600 } })
    }
    if (pathname === '/v1/users/me') return route.fulfill({ json: user })
    if (pathname === '/v1/auth/logout') return route.fulfill({ status: 204 })
    if (pathname === '/v1/admin/overview') {
      if (state.overviewFailure) return route.fulfill(invalid(404, 'Overview unavailable'))
      const pending = state.row.verificationStatus === 'pending'
      return route.fulfill({
        json: {
          totalUsers: 2, clientsCount: 1, providersCount: 1, suspendedProvidersCount: 0,
          openPostsCount: 0, activePostsCount: 0, completedPostsCount: 0, cancelledPostsCount: 0,
          unreadModerationCount: 0, pendingVerificationsCount: Number(pending),
          oldestPendingVerificationSubmittedAt: pending ? state.row.submittedAt : null,
        },
      })
    }
    if (pathname === '/v1/admin/verifications') {
      const status = call.params.status
      const matches = !status || status === 'all' || status === state.row.verificationStatus
      return route.fulfill({ json: {
        data: matches && call.params.page === '1' ? [state.row] : [],
        page: Number(call.params.page), limit: Number(call.params.limit), total: matches ? 1 : 0,
      } })
    }
    if (pathname === '/v1/admin/users' && method === 'GET') {
      const row = { ...state.row, id: provider.userId, role: 'provider', isSuspended: false, createdAt: provider.updatedAt }
      return route.fulfill({ json: { data: [row], page: 1, limit: 20, total: 1 } })
    }
    if (pathname.endsWith('/document')) {
      if (state.row.submissionId !== call.params.submissionId) {
        return route.fulfill(invalid(409, 'Submission replaced'))
      }
      return route.fulfill(image)
    }
    if (pathname === '/v1/admin/verifications/' + provider.userId && method === 'PATCH') {
      if (state.row.submissionId !== call.body.submissionId || state.row.verificationStatus !== 'pending') {
        return route.fulfill(invalid(409, 'Submission no longer pending'))
      }
      state.row = { ...state.row, verificationStatus: call.body.status, verificationRejectionReason: call.body.reason ?? null }
      return route.fulfill({ json: state.row })
    }
    return route.fulfill(invalid(404, 'Unexpected fixture route'))
  })
  return state
}

const reviewButton = (page) => page.getByRole('button', { name: 'مراجعة ' + provider.fullName })
const reviewDialog = (page) => page.getByRole('dialog', { name: 'مراجعة مستند الهوية' })
const confirmation = (page, action) => page.getByRole('dialog', { name: action + ' هذه الهوية؟' })
const actionButton = (dialog, name) => dialog.getByRole('button', { name, exact: true })
const pendingLink = (page) => page.locator('a[href="/admin/verifications?status=pending"]')

async function openReview(page) {
  await reviewButton(page).click()
  return reviewDialog(page)
}

async function signInWithDemoCredentials(page) {
  await page.locator('input[type=email]').fill('admin@absher.test')
  await page.locator('input[type=password]').fill('Admin123!')
  await page.getByRole('button', { name: 'تسجيل الدخول', exact: true }).click()
}

async function watchImageUrls(page) {
  await page.addInitScript(() => {
    const create = URL.createObjectURL
    const revoke = URL.revokeObjectURL
    window.imageUrls = { created: [], revoked: [] }
    URL.createObjectURL = (blob) => {
      const url = create.call(URL, blob)
      if (blob.type.startsWith('image/')) window.imageUrls.created.push(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      window.imageUrls.revoked.push(url)
      revoke.call(URL, url)
    }
  })
}

test('live auth and list failures never expose demo data', async ({ page }) => {
  const state = await gateway(page, {
    override(call) {
      if (call.pathname === '/v1/auth/refresh') return invalid(404, 'Refresh unavailable')
      if (call.pathname === '/v1/auth/login') return 'abort'
    },
  })
  await page.goto('/admin')
  await expect(page.getByText('Refresh unavailable')).toBeVisible()
  await signInWithDemoCredentials(page)
  await expect(page.getByText(/تعذّر الوصول إلى الخادم/)).toBeVisible()
  await expect(page.getByText(/وضع العرض التجريبي/)).toHaveCount(0)

  state.override = (call) => call.pathname === '/v1/admin/verifications' ? invalid(404, 'Queue unavailable') : undefined
  await page.goto('/admin/verifications')
  await expect(page.getByText('Queue unavailable')).toBeVisible()
  await expect(page.getByText('Layla Hassan')).toHaveCount(0)
})

test('demo mode is explicit and stays off the gateway', async ({ page }) => {
  const calls = []
  page.on('request', (request) => { if (new URL(request.url()).pathname.startsWith('/v1/')) calls.push(request.url()) })
  await page.goto('http://127.0.0.1:4176/admin/verifications')
  await expect(page.getByText(/وضع العرض التجريبي/)).toBeVisible()
  await signInWithDemoCredentials(page)
  await expect(page.getByRole('banner').getByText('وضع العرض التجريبي')).toBeVisible()
  await page.getByRole('button', { name: 'مراجعة Layla Hassan' }).click()
  await expect(reviewDialog(page).getByText('وضع العرض التجريبي')).toBeVisible()
  await actionButton(reviewDialog(page), 'اعتماد').click()
  await actionButton(confirmation(page, 'اعتماد'), 'اعتماد').click()
  await expect(page.getByText('تم اعتماد هوية Layla Hassan.')).toBeVisible()
  expect(calls).toEqual([])
})

test('keyboard review sends exactly the displayed submission and refreshes the queue, Users, and overview', async ({ page }) => {
  const state = await gateway(page)
  await watchImageUrls(page)
  await page.goto('/admin')
  await expect(page.getByText(/أقدم رفع معروف/)).toBeVisible()
  await pendingLink(page).click()
  await expect(page.getByRole('table', { name: 'طلبات التوثيق' })).toBeVisible()
  await expect(page.getByText(provider.email)).toHaveCount(0)
  await reviewButton(page).focus()
  await page.keyboard.press('Enter')
  const dialog = reviewDialog(page)
  await expect(dialog.getByText(provider.email)).toBeVisible()
  await actionButton(dialog, 'إغلاق').focus()
  await page.keyboard.press('Enter')
  await expect(reviewButton(page)).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(actionButton(dialog, 'رفض')).toBeEnabled()
  await actionButton(dialog, 'رفض').focus()
  await page.keyboard.press('Enter')
  const reason = dialog.getByRole('textbox', { name: 'سبب الرفض' })
  await expect(reason).toBeFocused()
  await reason.fill('  أب  ')
  await actionButton(dialog, 'متابعة الرفض').click()
  await expect(dialog.getByText('أدخل سببًا من 3 إلى 300 حرف.')).toBeVisible()
  await reason.fill('س'.repeat(301))
  await actionButton(dialog, 'متابعة الرفض').click()
  await expect(dialog.getByText('أدخل سببًا من 3 إلى 300 حرف.')).toBeVisible()
  await dialog.getByText('الصورة غير واضحة', { exact: true }).click()
  await expect(reason).toHaveValue('الصورة غير واضحة')
  await reason.fill('   الصورة غير واضحة بالكامل   ')
  await actionButton(dialog, 'متابعة الرفض').click()
  const confirm = confirmation(page, 'رفض')
  await expect(confirm.getByText('الصورة غير واضحة بالكامل', { exact: true })).toBeVisible()
  await actionButton(confirm, 'رفض').evaluate((button) => { button.click(); button.click() })
  await expect(page.getByText('تم رفض هوية ' + provider.fullName + '.')).toBeVisible()
  await expect(page.getByText('لا توجد طلبات توثيق معلّقة')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.imageUrls.revoked.length)).toBeGreaterThanOrEqual(1)
  expect(state.calls.filter(({ method }) => method === 'PATCH').map(({ body }) => body)).toEqual([
    { submissionId: 'upload-1', status: 'rejected', reason: 'الصورة غير واضحة بالكامل' },
  ])
  expect(state.calls.filter(({ pathname }) => pathname.endsWith('/document')).every(({ params }) => params.submissionId === 'upload-1')).toBe(true)
  await page.locator('a[href="/admin/users"]').first().click()
  await expect(page.getByText('مرفوض', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: /الصفحة الرئيسية/ }).click()
  await expect(page.getByText(/أقدم رفع معروف/)).toHaveCount(0)
  await expect(pendingLink(page).getByText('0', { exact: true })).toBeVisible()
})

test('mobile image tools keep the dialog and decision controls usable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 680 })
  const state = await gateway(page)
  await page.goto('/admin/verifications?sort=newest')
  await expect(page.getByRole('list', { name: 'طلبات التوثيق' })).toBeVisible()
  expect(state.calls.find((call) => call.pathname === '/v1/admin/verifications').params.sort).toBe('newest')
  const dialog = await openReview(page)
  const photo = dialog.getByRole('img', { name: 'مستند هوية ' + provider.fullName })
  await expect(photo).toBeVisible()
  const initial = await photo.boundingBox()
  await actionButton(dialog, 'تكبير').focus()
  await page.keyboard.press('Enter')
  await expect(dialog.getByText('150%')).toBeVisible()
  await actionButton(dialog, 'تدوير').click()
  await expect.poll(async () => (await photo.boundingBox()).height).toBeGreaterThan(initial.height)
  await expect(actionButton(dialog, 'اعتماد')).toBeInViewport()
  await actionButton(dialog, 'إعادة الضبط').click()
  await expect(dialog.getByText('100%')).toBeVisible()
})

test('the legacy queue stays readable without enabling unversioned decisions', async ({ page }) => {
  const legacy = { ...provider }
  delete legacy.submissionId
  delete legacy.submittedAt
  const state = await gateway(page, {
    row: legacy,
    override(call) {
      if (call.pathname === '/v1/admin/verifications' && call.params.sort) {
        return invalid(400, 'Invalid query', [{ field: 'sort', message: 'property sort should not exist' }])
      }
    },
  })
  await page.goto('/admin/verifications')
  await expect(page.getByText('ترتيب تاريخ الرفع غير متاح حاليًا.')).toBeVisible()
  await expect(page.getByText('تاريخ الرفع غير معروف')).toBeVisible()
  const dialog = await openReview(page)
  await expect(actionButton(dialog, 'اعتماد')).toBeDisabled()
  await expect(actionButton(dialog, 'رفض')).toBeDisabled()
  expect(state.calls.filter(({ pathname }) => pathname.endsWith('/document'))).toHaveLength(0)
})

test('historical submissions can be inspected with both decision actions disabled', async ({ page }) => {
  await gateway(page, { row: { ...provider, verificationStatus: 'rejected', submittedAt: null } })
  await page.goto('/admin/verifications?status=rejected')
  const dialog = await openReview(page)
  await expect(dialog.getByRole('img', { name: 'مستند هوية ' + provider.fullName })).toBeVisible()
  await expect(actionButton(dialog, 'اعتماد')).toBeDisabled()
  await expect(actionButton(dialog, 'رفض')).toBeDisabled()
})

test('a corrupt image and a closed in-flight preview cannot unlock decisions', async ({ page }) => {
  let allowImage
  const delayed = new Promise((resolve) => { allowImage = resolve })
  const state = await gateway(page, { override(call) {
    if (call.pathname.endsWith('/document')) return { contentType: 'image/png', body: 'broken image' }
  } })
  await watchImageUrls(page)
  await page.goto('/admin/verifications')
  const dialog = await openReview(page)
  await expect(dialog.getByText('تعذّر عرض الصورة.')).toBeVisible()
  await expect(actionButton(dialog, 'اعتماد')).toBeDisabled()
  state.override = async (call) => {
    if (!call.pathname.endsWith('/document')) return
    await delayed
    return image
  }
  const pendingRequest = page.waitForRequest((request) => new URL(request.url()).pathname.endsWith('/document'))
  await actionButton(dialog, 'إعادة المحاولة').click()
  await pendingRequest
  await actionButton(dialog, 'إغلاق').click()
  allowImage()
  await expect(reviewButton(page)).toBeFocused()
  await expect.poll(() => page.evaluate(() => window.imageUrls.revoked.length)).toBe(1)
  expect(await page.evaluate(() => window.imageUrls.created.length)).toBe(1)
})

test('a replaced photo blocks an open decision and requires a new review', async ({ page }) => {
  const state = await gateway(page)
  await watchImageUrls(page)
  await page.goto('/admin/verifications')
  await actionButton(await openReview(page), 'اعتماد').click()
  state.row = { ...provider, submissionId: 'upload-2' }
  await actionButton(confirmation(page, 'اعتماد'), 'اعتماد').click()
  await expect(page.getByText(/تغيّر الطلب أو سبق اتخاذ قرار/)).toBeVisible()
  await expect(reviewDialog(page)).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.imageUrls.revoked.length)).toBe(1)
  await actionButton(await openReview(page), 'اعتماد').click()
  await actionButton(confirmation(page, 'اعتماد'), 'اعتماد').click()
  await expect(page.getByText('تم اعتماد هوية ' + provider.fullName + '.')).toBeVisible()
  expect(state.calls.filter(({ method }) => method === 'PATCH').map(({ body }) => body.submissionId))
    .toEqual(['upload-1', 'upload-2'])
})

test('an uncertain decision resurfaces committed data without replay or false success', async ({ page }) => {
  const state = await gateway(page)
  state.override = (call) => {
    if (call.method !== 'PATCH') return
    state.row = { ...provider, verificationStatus: 'verified' }
    return 'abort'
  }
  await page.goto('/admin/verifications')
  await actionButton(await openReview(page), 'اعتماد').click()
  await actionButton(confirmation(page, 'اعتماد'), 'اعتماد').click()
  await expect(page.getByText(/تعذّر تأكيد نتيجة الإجراء/)).toBeVisible()
  await expect(page.getByText('لا توجد طلبات توثيق معلّقة')).toBeVisible()
  await expect(page.getByText(/تم اعتماد هوية/)).toHaveCount(0)
  expect(state.calls.filter(({ method }) => method === 'PATCH')).toHaveLength(1)
})

test('a shared refresh replays reads once and never replays a write', async ({ page }) => {
  const state = await gateway(page)
  await page.goto('/admin')
  await expect(page.getByText(/أقدم رفع معروف/)).toBeVisible()
  let releaseSecondRead
  const afterReplay = new Promise((resolve) => { releaseSecondRead = resolve })
  state.override = async ({ pathname, params, method }) => {
    if (pathname === '/v1/auth/refresh') return { json: { accessToken: 'test-token', expiresIn: 3600 } }
    if (pathname === '/v1/probe' && method === 'PATCH') return invalid(401, 'Expired')
    if (pathname === '/v1/probe') {
      const count = state.calls.filter((call) => call.params.key === params.key).length
      if (count === 1) {
        if (params.key === 'b') await afterReplay
        return invalid(401, 'Expired')
      }
      if (params.key === 'b') return invalid(403, 'Replayed read error')
      releaseSecondRead()
      return { json: { ok: true } }
    }
  }
  const result = await page.evaluate(async () => {
    const { apiClient } = await import('/src/api/client.ts')
    const requests = await Promise.allSettled([
      apiClient.get('/probe', { params: { key: 'a' } }),
      apiClient.get('/probe', { params: { key: 'b' } }),
      apiClient.patch('/probe'),
    ])
    return requests.map((entry) => entry.status === 'fulfilled' ? entry.value.data : entry.reason.code)
  })
  expect(result).toEqual([{ ok: true }, 'TEST', 'WRITE_REQUIRES_CONFIRMATION'])
  expect(state.calls.filter(({ pathname }) => pathname === '/v1/auth/refresh')).toHaveLength(2)
  expect(state.calls.filter(({ pathname, method }) => pathname === '/v1/probe' && method === 'PATCH')).toHaveLength(1)
  await expect(page.getByText(/أقدم رفع معروف/)).toBeVisible()
})

test('the overview distinguishes an initial failure from a failed refresh', async ({ page }) => {
  const state = await gateway(page, { overviewFailure: true })
  await page.goto('/admin')
  await expect(page.getByText('Overview unavailable')).toBeVisible()
  await expect(page.getByText('هويات بانتظار التوثيق')).toHaveCount(0)
  state.overviewFailure = false
  await page.getByRole('button', { name: 'إعادة المحاولة' }).click()
  await expect(page.getByText('هويات بانتظار التوثيق')).toBeVisible()
  const timestamp = await page.getByText(/^آخر تحديث:/).innerText()
  state.overviewFailure = true
  await page.getByRole('button', { name: 'تحديث', exact: true }).click()
  await expect(page.getByText(/تعذّر التحديث. آخر تحديث ناجح/)).toBeVisible()
  await expect(page.getByText('هويات بانتظار التوثيق')).toBeVisible()
  await expect(page.getByText(/^آخر تحديث:/)).toHaveText(timestamp)
})

test('404 during preview refreshes the queue without a decision attempt', async ({ page }) => {
  const state = await gateway(page, {
    override(call) {
      if (call.pathname.endsWith('/document')) return invalid(404, 'Document unavailable')
    },
  })
  await page.goto('/admin/verifications')
  await openReview(page)
  await expect(page.getByText(/لم يعد المستند أو السجل متاحًا/)).toBeVisible()
  await expect(reviewDialog(page)).toHaveCount(0)
  await expect.poll(() => state.calls.filter(({ pathname }) => pathname === '/v1/admin/verifications').length).toBe(2)
  expect(state.calls.filter(({ method }) => method === 'PATCH')).toHaveLength(0)
})

test('another admin finishing the last row returns the current admin to a valid queue page', async ({ page }) => {
  const state = await gateway(page, {
    override(call) {
      if (call.pathname !== '/v1/admin/verifications') return
      const stillPending = state.row.verificationStatus === 'pending'
      return { json: {
        data: stillPending && call.params.page === '2' ? [state.row] : [],
        page: Number(call.params.page), limit: 20, total: stillPending ? 21 : 20,
      } }
    },
  })
  await page.goto('/admin/verifications?page=2&sort=newest')
  await actionButton(await openReview(page), 'اعتماد').click()
  state.row = { ...provider, verificationStatus: 'rejected' }
  await actionButton(confirmation(page, 'اعتماد'), 'اعتماد').click()
  await expect(page.getByText(/تغيّر الطلب أو سبق اتخاذ قرار/)).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/verifications\?sort=newest$/)
  expect(state.row.verificationStatus).toBe('rejected')
})

test('refresh failure clears cached admin data and releases an open private preview', async ({ page }) => {
  const state = await gateway(page)
  await watchImageUrls(page)
  await page.goto('/admin/verifications')
  await expect(actionButton(await openReview(page), 'اعتماد')).toBeEnabled()
  state.override = (call) => {
    if (call.pathname === '/v1/probe') return invalid(401, 'Access token expired')
    if (call.pathname === '/v1/auth/refresh') return invalid(503, 'Refresh failed')
  }
  await page.evaluate(async () => {
    const { apiClient } = await import('/src/api/client.ts')
    await apiClient.get('/probe').catch(() => undefined)
  })
  await expect(page).toHaveURL(/\/admin\/login/)
  await expect(page.getByText('Refresh failed')).toBeVisible()
  await expect(reviewDialog(page)).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.imageUrls.revoked.length)).toBe(1)
  expect(await page.evaluate(async () => {
    const { queryClient } = await import('/src/api/queryClient.ts')
    return queryClient.getQueryCache().getAll().length
  })).toBe(0)
})
