import { z } from 'zod'
import { locationSchema } from '../../../shared/map/location.ts'

export const createPostSchema = locationSchema.safeExtend({
  categoryId: z.string().trim().min(1, 'Select a category.'),
  description: z.string().trim().min(1, 'Describe the service you need.'),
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
