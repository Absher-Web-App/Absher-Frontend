import { z } from 'zod'
import { pick } from '../../../shared/i18n/i18n.ts'

// Decimal strings avoid binary floating-point comparisons. Currency is not yet confirmed.
export const priceSchema = z.union([z.string(), z.number().finite()])
  .transform(String)
  .pipe(z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/, { error: () => pick('أدخل مبلغًا صحيحًا بمنزلتين عشريتين كحد أقصى.', 'Enter an amount with at most two decimal places.') }))
  .transform(value => {
    const [whole, fraction = ''] = value.split('.')
    return `${BigInt(whole)}.${fraction.padEnd(2, '0')}`
  })
  .refine(value => value !== '0.00', { error: () => pick('يجب أن يكون المبلغ أكبر من 0.', 'Enter an amount greater than zero.') })

const optionalText = z.string().trim().transform(value => value || undefined).optional()
export const feedFiltersSchema = z.object({
  categoryId: optionalText,
  city: optionalText,
  area: optionalText,
  timingType: z.enum(['asap', 'scheduled']).optional(),
  maxPrice: priceSchema.optional(),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  // No backend sort whitelist has been supplied. Reject arbitrary URL sort keys.
  sort: z.never().optional(),
})
export type FeedFilters = z.infer<typeof feedFiltersSchema>

export function parseFeedSearch(search: URLSearchParams) {
  const values: Record<string, string> = {}
  for (const key of ['categoryId', 'city', 'area', 'timingType', 'maxPrice', 'page', 'pageSize', 'sort']) {
    const value = search.get(key)
    if (value !== null && value !== '') values[key] = value
  }
  return feedFiltersSchema.safeParse(values)
}

export function feedSearchParams(input: FeedFilters): URLSearchParams {
  const filters = feedFiltersSchema.parse(input)
  const search = new URLSearchParams()
  for (const key of ['categoryId', 'city', 'area', 'timingType', 'maxPrice', 'page', 'pageSize'] as const) {
    const value = filters[key]
    if (value !== undefined) search.set(key, String(value))
  }
  return search
}

export function changedFeedFilters(input: unknown): FeedFilters {
  return feedFiltersSchema.parse({ ...feedFiltersSchema.parse(input), page: 1 })
}

export function priceMinorUnits(value: string): bigint {
  return BigInt(priceSchema.parse(value).replace('.', ''))
}
