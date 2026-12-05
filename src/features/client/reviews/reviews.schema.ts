import { intlLocale, pick } from '../../../shared/i18n/i18n.ts'
import type { CompleteAndRateInput } from './reviews.types.ts'

export const PRIVATE_NOTE_MAX_LENGTH = 1000

export function validateReview({ rating, privateNote }: CompleteAndRateInput): CompleteAndRateInput {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error(pick('اختر تقييمًا بعدد صحيح من 1 إلى 5.', 'Choose a whole-number rating from 1 to 5.'))
  }

  const note = privateNote?.trim()
  if (note && [...note].length > PRIVATE_NOTE_MAX_LENGTH) {
    const limit = PRIVATE_NOTE_MAX_LENGTH.toLocaleString(intlLocale())
    throw new Error(pick(`يجب ألا تتجاوز الملاحظة الخاصة ${limit} حرف.`, `Private note must be ${limit} characters or fewer.`))
  }
  return note ? { rating, privateNote: note } : { rating }
}
