import { z } from 'zod'
import { pick } from '../../../shared/i18n/i18n.ts'
import { priceMinorUnits, priceSchema } from '../feed/feedFilters.schema.ts'

export function createOfferSchema(maxPrice: string) {
  const maximum = priceMinorUnits(maxPrice)
  return z.object({ offeredPrice: priceSchema.pipe(z.string().refine(value => priceMinorUnits(value) <= maximum,
    { error: () => pick('لا يمكن أن يتجاوز عرضك السعر الأقصى للطلب.', 'Your offer cannot exceed the post maximum.') })) })
}
export type SubmitOfferInput = { offeredPrice: string }
