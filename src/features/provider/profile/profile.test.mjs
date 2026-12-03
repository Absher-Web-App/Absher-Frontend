import assert from 'node:assert/strict'
import test from 'node:test'
import { parseOwnProviderProfile, parseProviderProfile } from './profile.types.ts'
import { profileUpdateSchema, verificationFileSchema } from './profile.schema.ts'
import { createProviderDatabase } from '../../../mocks/provider/database.ts'

const profile = { id: 'profile-1', displayName: 'Provider', city: 'City', photoUrl: null, bio: null, avgRating: null, completedJobsCount: 0 }

test('profile normalizes numeric strings, keeps nullable values and excludes private fields', () => {
  assert.deepEqual(parseProviderProfile({ ...profile, avgRating: '4.75', completedJobsCount: '12',
    phone: 'private', email: 'private', adminNotes: 'private', passwordHash: 'private',
    verificationStatus: 'rejected', hasIdDocument: true, verificationRejectionReason: 'private',
    verification: { verificationRejectionReason: 'private' } }, profile.id),
  { ...profile, avgRating: 4.75, completedJobsCount: 12 })
  assert.deepEqual(parseProviderProfile(profile, profile.id), profile)
})

test('profile rejects mismatched IDs, unsafe photos, invalid ratings and counts', () => {
  for (const change of [{ id: 'another-profile' }, { avgRating: '' }, { avgRating: 'NaN' }, { avgRating: 6 },
    { completedJobsCount: null }, { completedJobsCount: -1 }, { completedJobsCount: 1.5 },
    { photoUrl: 'javascript:alert(1)' }, { photoUrl: '//other.test/photo' }, { photoUrl: '/\\other.test/photo' }]) {
    assert.throws(() => parseProviderProfile({ ...profile, ...change }, profile.id))
  }
  for (const photoUrl of ['https://example.test/photo.png', '/images/profile.png']) {
    assert.equal(parseProviderProfile({ ...profile, photoUrl }, profile.id).photoUrl, photoUrl)
  }
})

test('own provider profile requires valid verification fields', () => {
  const response = { userId: profile.id, fullName: profile.displayName, avatarUrl: null, city: 'City', bio: null,
    verificationStatus: 'rejected', hasIdDocument: true, verificationRejectionReason: 'Photo is blurred',
    avgRating: null, completedJobsCount: 0 }
  assert.deepEqual(parseOwnProviderProfile(response, profile.id), { ...profile, verification: {
    verificationStatus: 'rejected', hasIdDocument: true, verificationRejectionReason: 'Photo is blurred',
  } })
  for (const change of [{ verificationStatus: 'unknown' }, { hasIdDocument: 'true' },
    { verificationRejectionReason: undefined }, { verificationRejectionReason: 123 }]) {
    assert.throws(() => parseOwnProviderProfile({ ...response, ...change }, profile.id))
  }
})

test('verification file validation allows only JPEG, PNG and WebP up to 5 MB', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
    assert.equal(verificationFileSchema.safeParse(new File(['id'], 'photo', { type })).success, true)
  }
  assert.equal(verificationFileSchema.safeParse(new File([new Uint8Array(5 * 1024 * 1024)], 'id.png', { type: 'image/png' })).success, true)
  for (const file of [null, new File([], 'empty.png', { type: 'image/png' }),
    new File(['id'], 'id.png', { type: 'application/pdf' }),
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })]) {
    assert.equal(verificationFileSchema.safeParse(file).success, false)
  }
})

test('bio payload permits clearing and contains no read-only statistics or photo', () => {
  assert.deepEqual(profileUpdateSchema.parse({ bio: ' A bio ', avgRating: 5, completedJobsCount: 100, photoUrl: 'photo' }), { bio: 'A bio' })
  assert.deepEqual(profileUpdateSchema.parse({ bio: '   ' }), { bio: '' })
  assert.equal(profileUpdateSchema.safeParse({ bio: null }).success, false)
})

test('mock bio update is confirmed by a fresh read and leaves statistics unchanged', async () => {
  const db = createProviderDatabase(profile.id)
  const signal = new AbortController().signal
  const before = await db.getProfile(signal)
  await db.updateProfile({ bio: ' New bio ', avgRating: 5, completedJobsCount: 99 })
  assert.deepEqual(await db.getProfile(signal), { ...before, bio: 'New bio' })
  await db.updateProfile({ bio: '' })
  assert.equal((await db.getProfile(signal)).bio, '')
  const nextSession = createProviderDatabase(profile.id)
  assert.equal((await nextSession.getProfile(signal)).bio, before.bio)
  db.dispose()
  nextSession.dispose()
})
