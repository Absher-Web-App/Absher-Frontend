import assert from 'node:assert/strict'
import test from 'node:test'
import { registrationSchema, loginSchema } from './auth.schema.ts'
import { retryAfterDeadline } from '../../shared/api/retryAfter.ts'

test('auth schemas reject missing/null fields, malformed email and short passwords', () => {
  const input = { name: ' Provider ', email: ' TEST@EXAMPLE.COM ', phone: ' 123 ', city: ' City ', password: 'password1', role: 'admin' }
  assert.deepEqual(registrationSchema.parse(input), { name: 'Provider', email: 'test@example.com', phone: '123', city: 'City', password: 'password1' })
  for (const value of [null, {}, { ...input, email: null }, { ...input, email: 'invalid' }, { ...input, password: 'short' }, { ...input, city: ' ' }]) assert.equal(registrationSchema.safeParse(value).success, false)
  assert.equal(loginSchema.safeParse({ email: 'test@example.com', password: '' }).success, false)
})

test('Retry-After accepts seconds and HTTP dates and ignores malformed or elapsed values', () => {
  const now = Date.parse('2026-12-01T10:00:00Z')
  assert.equal(retryAfterDeadline('30', now), now + 30_000)
  assert.equal(retryAfterDeadline('Tue, 01 Dec 2026 10:01:00 GMT', now), now + 60_000)
  for (const value of [null, '', 'nonsense', '0', 'Tue, 01 Dec 2026 09:00:00 GMT']) assert.equal(retryAfterDeadline(value, now), undefined)
})
