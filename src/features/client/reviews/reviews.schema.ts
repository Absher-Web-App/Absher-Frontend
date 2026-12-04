import type { CompleteAndRateInput } from './reviews.types.ts'

export const PRIVATE_NOTE_MAX_LENGTH = 1000

export function validateReview({ rating, privateNote }: CompleteAndRateInput): CompleteAndRateInput {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Choose a whole-number rating from 1 to 5.')
  }

  const note = privateNote?.trim()
  if (note && [...note].length > PRIVATE_NOTE_MAX_LENGTH) {
    throw new Error(`Private note must be ${PRIVATE_NOTE_MAX_LENGTH.toLocaleString('en-US')} characters or fewer.`)
  }
  return note ? { rating, privateNote: note } : { rating }
}
