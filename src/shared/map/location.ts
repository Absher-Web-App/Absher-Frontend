import { z } from 'zod'
import { text as inLang, type Text } from '../i18n/i18n.ts'

export type MapPoint = { latitude: number; longitude: number }

// A future map picker can supply the same point as the browser location adapter.
export type MapAdapter = { getPoint(): Promise<MapPoint> }

export const browserLocation: MapAdapter = {
  getPoint() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Location is unavailable.'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
        reject,
        { timeout: 10000, enableHighAccuracy: true },
      )
    })
  },
}

function coordinate(limit: number, label: Text) {
  return z.string().trim().transform((text, ctx) => {
    if (!text) return null
    const value = Number(text)
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || Math.abs(value) > limit) {
      ctx.addIssue({ code: 'custom', message: inLang({
        ar: `يجب أن يكون ${label.ar} بين ${-limit} و${limit}.`,
        en: `${label.en} must be between ${-limit} and ${limit}.`,
      }) })
      return z.NEVER
    }
    return value
  })
}

export const locationSchema = z.object({
  city: z.string().trim().min(1, { error: () => inLang({ ar: 'أدخل المدينة.', en: 'Enter the city.' }) }),
  area: z.string().trim().min(1, { error: () => inLang({ ar: 'أدخل المنطقة.', en: 'Enter the area.' }) }),
  exact_address: z.string().trim().transform(value => value || null),
  latitude: coordinate(90, { ar: 'خط العرض', en: 'Latitude' }),
  longitude: coordinate(180, { ar: 'خط الطول', en: 'Longitude' }),
}).refine(location => (location.latitude === null) === (location.longitude === null), {
  error: () => inLang({ ar: 'أدخل خطي العرض والطول معًا، أو اتركهما فارغين.', en: 'Enter both latitude and longitude, or leave both blank.' }),
  path: ['latitude'],
})

export type PostLocation = z.output<typeof locationSchema>
