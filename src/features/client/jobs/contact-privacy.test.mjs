import assert from 'node:assert/strict'
import test from 'node:test'
import { QueryClient } from '@tanstack/react-query'
import { installClientContactPrivacy } from './contact-privacy.ts'

test('a failed lifecycle read removes cached contact and preserves the error until recovery', async t => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const stop = installClientContactPrivacy(client)
  t.after(() => { stop(); client.clear() })
  const key = ['client', 'client-1', 'post', 'post-1', 'lifecycle']
  const post = { id: 'post-1', status: 'assigned', isExpired: false, offersCount: 0,
    assignedProviderId: 'provider-1', providerContact: { providerId: 'provider-1', phone: '+966500000000' } }
  await client.fetchQuery({ queryKey: key, queryFn: async () => post })
  await assert.rejects(client.fetchQuery({ queryKey: key, staleTime: 0, queryFn: async () => { throw new Error('Access unavailable') } }))
  assert.equal(client.getQueryData(key).providerContact, null)
  assert.equal(client.getQueryState(key).status, 'error')
  await client.fetchQuery({ queryKey: key, staleTime: 0, queryFn: async () => post })
  assert.equal(client.getQueryData(key).providerContact.phone, '+966500000000')
})
