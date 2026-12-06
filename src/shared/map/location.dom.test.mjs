import assert from 'node:assert/strict'
import test from 'node:test'
import { domHarness } from '../../test/domHarness.mjs'

test('captured point fills an editable address and opens the same provider pin', async t => {
  const h = await domHarness(t)
  const { LocationFields } = await h.load('shared/map/LocationFields.tsx')
  const { ClientContactCard } = await h.load('features/provider/jobs/components/ClientContactCard.tsx')
  const point = { latitude: 0, longitude: -1.234567 }
  let permission = true
  const adapter = { async getPoint() {
    if (!permission) throw new Error('Permission denied')
    return point
  } }
  let lookupUrl
  globalThis.fetch = async url => {
    lookupUrl = url
    return Response.json({ features: [{ properties: { housenumber: '5', street: 'Test Street', city: 'Test City' } }] })
  }
  await h.render(LocationFields, { adapter, locating: false, onLocatingChange() {} })
  const input = name => h.find('[name=' + name + ']').value
  assert.equal(h.find('[name=latitude]').type, 'hidden')
  assert.equal(h.find('[name=longitude]').type, 'hidden')
  await h.click('.app-locate')
  assert.equal(lookupUrl.searchParams.get('lat'), '0')
  assert.equal(lookupUrl.searchParams.get('lon'), '-1.234567')
  assert.equal(input('exact_address'), '5 Test Street, Test City')
  globalThis.fetch = async () => Response.json({ features: [] })
  await h.click('.app-locate')
  assert.ok(h.find('[role=status]'))
  assert.equal(input('exact_address'), '')
  assert.equal(Number(input('latitude')), point.latitude)
  assert.equal(Number(input('longitude')), point.longitude)
  await h.fill('[name=exact_address]', 'Side entrance')
  permission = false
  await h.click('.app-locate')
  assert.equal(input('exact_address'), 'Side entrance')

  const clientContact = { ...point, exactAddress: input('exact_address'), phone: null }
  const show = (status, contact) => h.render(ClientContactCard, { job: { post: { status }, clientContact: contact } })
  await show('assigned', clientContact)
  assert.match(h.container.textContent, /Side entrance/)
  const maps = 'a[href^="https://www.google.com/maps/"]'
  assert.equal(new URL(h.find(maps).href).searchParams.get('query'), '0,-1.234567')
  await show('completed', clientContact)
  assert.equal(h.find(maps), null)
  await show('assigned', { ...clientContact, latitude: null, longitude: null })
  assert.equal(h.find(maps), null)
})
