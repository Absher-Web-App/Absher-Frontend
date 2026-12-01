import { z } from 'zod'
import { priceMinorUnits, priceSchema } from '../feed/feedFilters.schema.ts'

export function createOfferSchema(maxPrice: string) {
  const maximum = priceMinorUnits(maxPrice)
  return z.object({ offeredPrice: priceSchema.pipe(z.string().refine(value => priceMinorUnits(value) <= maximum, 'Your offer cannot exceed the post maximum.')) })
}
export type SubmitOfferInput = { offeredPrice: string }
