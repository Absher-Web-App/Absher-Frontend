import { z } from 'zod'
import { locationSchema } from '../../../shared/map/location.ts'

export const createPostSchema = locationSchema.safeExtend({
  categoryId: z.string().trim().min(1, 'Select a category.'),
  city: locationSchema.shape.city.min(2, 'Enter at least 2 characters for the city.').max(60, 'Use at most 60 characters for the city.'),
  area: locationSchema.shape.area.min(2, 'Enter at least 2 characters for the area.').max(80, 'Use at most 80 characters for the area.'),
  exact_address: z.string().trim().max(250, 'Use at most 250 characters for the address.').transform(value => value || null),
  description: z.string().trim().min(10, 'Describe the service in at least 10 characters.')
    .max(1000, 'Use at most 1000 characters.'),
  max_price: z.string().trim().regex(/^\d{1,10}(?:\.\d{1,2})?$/, 'Enter a price with up to ten whole digits and two decimal places.')
    .transform(Number).refine(value => value > 0, 'Maximum price must be positive.'),
  timing_type: z.enum(['asap', 'scheduled']),
  localTime: z.iso.datetime({ local: true }).refine(value => new Date(value).getTime() > Date.now(),
    'Choose a time in the future.'),
}).transform(({ localTime, ...post }) => {
  const time = new Date(localTime).toISOString()
  return {
    ...post,
    expires_at: post.timing_type === 'asap' ? time : null,
    scheduled_at: post.timing_type === 'scheduled' ? time : null,
  }
})

export type CreatePost = z.output<typeof createPostSchema>
