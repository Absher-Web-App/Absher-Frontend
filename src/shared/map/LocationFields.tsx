import { useEffect, useRef, useState, type ReactNode } from 'react'
import { reverseAddress } from './reverseAddress'
import { useLang } from '../i18n/i18n'
import { browserLocation, type MapAdapter } from './location'
import './LocationFields.css'

type LocationFieldsProps = {
  adapter?: MapAdapter
  locating: boolean
  onLocatingChange: (locating: boolean) => void
  /** Legend content; defaults to the plain title. */
  legend?: ReactNode
  disabled?: boolean
}

/** An OpenStreetMap view centred on the point, with a marker on it. */
function mapUrl(latitude: string, longitude: string) {
  const lat = Number(latitude)
  const lon = Number(longitude)
  const span = 0.006
  const bbox = [lon - span, lat - span / 2, lon + span, lat + span / 2].map(value => value.toFixed(6)).join(',')
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`
}

const PinIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
  </svg>
)

export function LocationFields({ adapter = browserLocation, locating, onLocatingChange, legend, disabled = false }: LocationFieldsProps) {
  const { tr } = useLang()
  const [point, setPoint] = useState({ latitude: '', longitude: '' })
  const [error, setError] = useState('')
  const [address, setAddress] = useState('')
  const [autofilled, setAutofilled] = useState(false)
  const lookup = useRef<AbortController | null>(null)
  useEffect(() => () => lookup.current?.abort(), [])

  function clearSuggestedAddress() {
    if (autofilled) {
      setAddress('')
      setAutofilled(false)
    }
  }

  async function locate() {
    lookup.current?.abort()
    const controller = new AbortController()
    lookup.current = controller
    onLocatingChange(true)
    setError('')
    try {
      const coords = await adapter.getPoint()
      if (controller.signal.aborted) return
      setPoint({ latitude: coords.latitude.toFixed(6), longitude: coords.longitude.toFixed(6) })
      clearSuggestedAddress()
      try {
        const suggested = await reverseAddress(coords, controller.signal)
        if (controller.signal.aborted) return
        setAddress(suggested)
        setAutofilled(true)
      } catch {
        if (!controller.signal.aborted) setError(tr('تم تحديد الموقع. تعذّر العثور على العنوان، يمكنك إدخاله يدويًا.', 'Location captured. We couldn’t find the address. You can enter it manually.'))
      }
    } catch {
      if (controller.signal.aborted) return
      setError(tr('تعذّر تحديد موقعك. يمكنك إدخال العنوان يدويًا.', 'Couldn’t find your location. You can enter the address manually.'))
    } finally {
      if (!controller.signal.aborted) onLocatingChange(false)
    }
  }

  const located = point.latitude !== '' && point.longitude !== ''

  return (
    <fieldset className="loc-card" disabled={disabled}>
      <legend className="loc-title"><PinIcon />{legend ?? tr('موقع الخدمة', 'Service location')}</legend>

      <div className="loc-map" data-located={located || undefined}>
        {located
          ? <iframe title={tr('خريطة موقع الخدمة', 'Service location map')} src={mapUrl(point.latitude, point.longitude)} loading="lazy" referrerPolicy="no-referrer" />
          : <span className="loc-map-pin"><PinIcon size={40} /></span>}
        <button type="button" className="loc-locate app-locate" disabled={locating} onClick={() => { void locate() }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          {locating ? tr('جارٍ تحديد الموقع…', 'Finding your location…') : tr('استخدام موقعي الحالي', 'Use my current location')}
        </button>
      </div>

      <label className="loc-address">
        <span className="loc-address-icon"><PinIcon size={18} /></span>
        <span className="loc-sr">{tr('العنوان التفصيلي', 'Exact address')}</span>
        <input name="exact_address" dir="auto" autoComplete="street-address" maxLength={250} readOnly={locating}
          placeholder={tr('العنوان التفصيلي، مثل: دمشق - المزة', 'Exact address, e.g. Damascus - Mazzeh')}
          value={address} onChange={event => { setAddress(event.target.value); setAutofilled(false) }} />
      </label>
      <input type="hidden" name="latitude" value={point.latitude} />
      <input type="hidden" name="longitude" value={point.longitude} />

      <p className="loc-hint">
        {tr('يظهر العنوان فقط للمزوّد الذي تختار عرضه. يستخدم Photon إحداثياتك للعثور على العنوان.', 'The address is shown only to the provider you choose. Photon uses your coordinates to find the address.')}{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </p>
      {error && <p className="alert alert--warning" role="status">{error}</p>}
    </fieldset>
  )
}
