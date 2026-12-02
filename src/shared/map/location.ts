import { z } from 'zod'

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
        { timeout: 10000 },
      )
    })
  },
}

function coordinate(limit: number, label: string) {
  return z.string().trim().transform((text, ctx) => {
    if (!text) return null
    const value = Number(text)
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || Math.abs(value) > limit) {
      ctx.addIssue({ code: 'custom', message: `${label} must be between ${-limit} and ${limit}.` })
      return z.NEVER
    }
    return value
  })
}

export const locationSchema = z.object({
  city: z.string().trim().min(1, 'Enter the city.'),
  area: z.string().trim().min(1, 'Enter the area.'),
  exact_address: z.string().trim().transform(value => value || null),
  latitude: coordinate(90, 'Latitude'),
  longitude: coordinate(180, 'Longitude'),
}).refine(location => (location.latitude === null) === (location.longitude === null), {
  message: 'Enter both latitude and longitude, or leave both blank.',
  path: ['latitude'],
})

export type PostLocation = z.output<typeof locationSchema>
