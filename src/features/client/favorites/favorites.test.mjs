import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { domHarness } from '../../../test/domHarness.mjs'

const omar = { id: 'provider-1', displayName: 'Omar', photoUrl: null, avgRating: 4.8, completedJobsCount: 24 }

test('a client saves and removes a favorite provider, kept per account across reloads', async t => {
  const h = await domHarness(t)
  await h.act(async () => h.session.signIn({ email: 'client@example.test', password: 'password' }))
  const { FavoriteButton } = await h.load('features/client/favorites/FavoriteButton.tsx')
  const { useFavorites } = await h.load('features/client/favorites/favorites.store.ts')
  function Favorites() {
    const { list } = useFavorites()
    return createElement('div', null,
      createElement(FavoriteButton, { provider: omar }),
      createElement('output', null, list.map(item => item.displayName).join(',')))
  }
  await h.render(Favorites)
  const button = () => h.find('.favorite-button')
  assert.equal(button().getAttribute('aria-pressed'), 'false')
  assert.equal(button().getAttribute('aria-label'), 'إضافة Omar إلى المفضلة')

  await h.act(async () => button().click())
  assert.equal(button().getAttribute('aria-pressed'), 'true')
  assert.equal(h.find('output').textContent, 'Omar')
  const saved = JSON.parse(h.dom.window.localStorage.getItem('absher-favorites:mock-client'))
  assert.deepEqual(saved.map(item => [item.id, item.displayName, item.city]), [['provider-1', 'Omar', null]])

  await h.act(async () => button().click())
  assert.equal(button().getAttribute('aria-pressed'), 'false')
  assert.equal(h.find('output').textContent, '')
  assert.deepEqual(JSON.parse(h.dom.window.localStorage.getItem('absher-favorites:mock-client')), [])
})

test('damaged saved data is ignored, and providers get no favorites button', async t => {
  const h = await domHarness(t)
  h.dom.window.localStorage.setItem('absher-favorites:mock-client', '[{"id":42},"x",null]')
  await h.act(async () => h.session.signIn({ email: 'client@example.test', password: 'password' }))
  const { FavoriteButton } = await h.load('features/client/favorites/FavoriteButton.tsx')
  const { useFavorites } = await h.load('features/client/favorites/favorites.store.ts')
  function Favorites() {
    return createElement('div', null,
      createElement(FavoriteButton, { provider: omar }),
      createElement('output', null, String(useFavorites().list.length)))
  }
  await h.render(Favorites)
  assert.equal(h.find('output').textContent, '0')
  assert.ok(h.find('.favorite-button'))

  await h.providerLogin()
  await h.waitFor(() => !h.find('.favorite-button'))
})
