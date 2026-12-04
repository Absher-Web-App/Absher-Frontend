import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateReview } from './reviews.schema.ts'

test('accepts a 1,000-character private note and rejects 1,001 characters', () => {
  for (const character of ['a', '🦊']) {
    const privateNote = character.repeat(1000)
    assert.deepEqual(validateReview({ rating: 5, privateNote }), { rating: 5, privateNote })
    assert.deepEqual(validateReview({ rating: 5, privateNote: `  ${privateNote}  ` }), { rating: 5, privateNote })
    assert.throws(
      () => validateReview({ rating: 5, privateNote: privateNote + character }),
      /Private note must be 1,000 characters or fewer/,
    )
  }
})
