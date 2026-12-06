import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement, StrictMode } from 'react'
import { domHarness } from '../../../test/domHarness.mjs'

/** jsdom lacks modal dialogs. Mirror the browser: close() queues a 'close' event. */
function polyfillDialog(window) {
  const proto = window.HTMLDialogElement.prototype
  proto.showModal = function () { this.setAttribute('open', '') }
  proto.close = function () {
    if (!this.hasAttribute('open')) return
    this.removeAttribute('open')
    setTimeout(() => this.dispatchEvent(new window.Event('close')), 0)
  }
}

test('feed popup stays open under StrictMode, validates, and submits an offer', async t => {
  const h = await domHarness(t, { path: '/provider/posts' })
  polyfillDialog(h.dom.window)
  await h.providerLogin()
  const { AppRouter } = await h.load('app/router/AppRouter.tsx')
  await h.render(() => createElement(StrictMode, null, createElement(AppRouter)))
  await h.waitFor(() => h.find('.feed-card-actions .feed-button-ghost'))
  await h.click('.feed-card-actions .feed-button-ghost')
  await h.waitFor(() => h.find('dialog.offer-dialog input[name="offeredPrice"]'))
  // Give any queued 'close' event a chance to fire: the popup must still be there.
  await h.act(async () => { await new Promise(resolve => setTimeout(resolve, 50)) })
  assert.ok(h.find('dialog.offer-dialog[open]'), 'popup closed itself right after opening')
  assert.match(h.find('dialog.offer-dialog').textContent, /تقديم عرض سعر/)

  await h.waitFor(() => !h.find('dialog.offer-dialog fieldset').disabled)
  await h.fill('dialog.offer-dialog input[name="offeredPrice"]', '999999')
  await h.submit('dialog.offer-dialog form')
  assert.match(h.find('dialog.offer-dialog').textContent, /لا يمكن أن يتجاوز عرضك السعر الأقصى/)

  await h.fill('dialog.offer-dialog input[name="offeredPrice"]', '1')
  await h.submit('dialog.offer-dialog form')
  await h.waitFor(() => h.find('dialog.offer-dialog')?.textContent.includes('تم إرسال عرضك بنجاح'))

  await h.click('dialog.offer-dialog .offer-dialog-button--ghost')
  assert.equal(h.find('dialog.offer-dialog'), null)
})
