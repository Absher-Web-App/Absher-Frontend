import { z } from 'zod'
import { pick } from '../../../shared/i18n/i18n.ts'
import { locationSchema } from '../../../shared/map/location.ts'

/** A zod message read at validation time, so it follows the current language. */
const say = (ar: string, en: string) => ({ error: () => pick(ar, en) })

export const createPostSchema = locationSchema.safeExtend({
  categoryId: z.string(say('اختر فئة الخدمة.', 'Select a category.')).trim().min(1, say('اختر فئة الخدمة.', 'Select a category.')),
  city: locationSchema.shape.city
    .min(2, say('أدخل حرفين على الأقل لاسم المدينة.', 'Enter at least 2 characters for the city.'))
    .max(60, say('اكتب 60 حرفًا على الأكثر لاسم المدينة.', 'Use at most 60 characters for the city.')),
  area: locationSchema.shape.area
    .min(2, say('أدخل حرفين على الأقل لاسم المنطقة.', 'Enter at least 2 characters for the area.'))
    .max(80, say('اكتب 80 حرفًا على الأكثر لاسم المنطقة.', 'Use at most 80 characters for the area.')),
  exact_address: z.string().trim()
    .max(250, say('اكتب 250 حرفًا على الأكثر للعنوان.', 'Use at most 250 characters for the address.'))
    .transform(value => value || null),
  description: z.string(say('صف الخدمة في 10 أحرف على الأقل.', 'Describe the service in at least 10 characters.')).trim()
    .min(10, say('صف الخدمة في 10 أحرف على الأقل.', 'Describe the service in at least 10 characters.'))
    .max(1000, say('اكتب 1000 حرف على الأكثر.', 'Use at most 1000 characters.')),
  max_price: z.string(say('أدخل السعر الأقصى.', 'Enter the maximum price.')).trim()
    .regex(/^\d{1,10}(?:\.\d{1,2})?$/, say('أدخل سعرًا من عشرة أرقام صحيحة كحد أقصى ومنزلتين عشريتين.', 'Enter a price with up to ten whole digits and two decimal places.'))
    .transform(Number).refine(value => value > 0, say('يجب أن يكون السعر الأقصى أكبر من صفر.', 'Maximum price must be positive.')),
  timing_type: z.enum(['asap', 'scheduled'], say('اختر التوقيت.', 'Choose the timing.')),
  localTime: z.iso.datetime({ local: true, ...say('اختر التاريخ والوقت.', 'Choose a date and time.') })
    .refine(value => new Date(value).getTime() > Date.now(), say('اختر وقتًا في المستقبل.', 'Choose a time in the future.')),
}).transform(({ localTime, ...post }) => {
  const time = new Date(localTime).toISOString()
  return {
    ...post,
    expires_at: post.timing_type === 'asap' ? time : null,
    scheduled_at: post.timing_type === 'scheduled' ? time : null,
  }
})

export type CreatePost = z.output<typeof createPostSchema>
