import type { MapPoint } from './location'

export async function reverseAddress(point: MapPoint, signal: AbortSignal): Promise<string> {
  const url = new URL(import.meta.env.VITE_PHOTON_REVERSE_URL || 'https://photon.komoot.io/reverse')
  url.searchParams.set('lat', String(point.latitude))
  url.searchParams.set('lon', String(point.longitude))
  const response = await fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  })
  if (!response.ok) throw new Error('Address lookup failed')
  const data = await response.json()
  const place = data.features?.[0]?.properties
  if (!place) throw new Error('No nearby address')
  const street = [place.housenumber, place.street].filter(Boolean).join(' ')
  const parts = [place.name === place.street ? undefined : place.name, street, place.district,
    place.city || place.county, place.state, place.country].filter(part => typeof part === 'string' && part.trim())
  const address = [...new Set(parts)].join(', ')
  if (!address) throw new Error('No nearby address')
  return address.slice(0, 250)
}
