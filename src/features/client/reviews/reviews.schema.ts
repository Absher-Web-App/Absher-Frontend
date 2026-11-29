import type { CompleteAndRateInput } from './reviews.types.ts'

export function validateReview({ rating, privateNote }: CompleteAndRateInput): CompleteAndRateInput {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Choose a whole-number rating from 1 to 5.')
  }

  const note = privateNote?.trim()
  return note ? { rating, privateNote: note } : { rating }
}
