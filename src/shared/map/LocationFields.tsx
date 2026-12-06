import { useEffect, useRef, useState, type ReactNode } from 'react'
import { reverseAddress } from './reverseAddress'
import { useLang } from '../i18n/i18n'
import { browserLocation, type MapAdapter } from './location'

type LocationFieldsProps = {
  adapter?: MapAdapter
  locating: boolean
  onLocatingChange: (locating: boolean) => void
  /** Legend content; defaults to the plain title. */
  legend?: ReactNode
  disabled?: boolean
}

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
      setError(tr('تعذّر تحديد موقعك. أدخل الإحداثيات يدويًا أو اتركها فارغة.', "Couldn't find your location. Enter the coordinates yourself or leave them blank."))
    } finally {
      if (!controller.signal.aborted) onLocatingChange(false)
    }
  }

  return (
    <fieldset className="app-form-section" disabled={disabled}>
      <legend>{legend ?? tr('موقع الخدمة', 'Service location')}</legend>
      <div className="app-fields">
        <label className="app-field">{tr('المدينة', 'City')} <input name="city" required autoComplete="address-level2" /></label>
        <label className="app-field">{tr('المنطقة أو الحي', 'Area or neighborhood')} <input name="area" required autoComplete="address-level3" /></label>
        <label className="app-field app-field-wide">
          {tr('العنوان التفصيلي', 'Exact address')} <span className="app-field-hint">{tr('اختياري، ويظهر فقط للمزوّد الذي تختاره.', 'Optional. Shown only to the provider you choose.')}</span>
          <input name="exact_address" autoComplete="street-address" maxLength={250} readOnly={locating}
            value={address} onChange={event => { setAddress(event.target.value); setAutofilled(false) }} />
        </label>
        <label className="app-field">{tr('خط العرض', 'Latitude')} <span className="app-field-hint">{tr('اختياري', 'Optional')}</span>
          <input name="latitude" inputMode="decimal" dir="ltr" readOnly={locating}
            value={point.latitude} onChange={event => { clearSuggestedAddress(); setPoint({ ...point, latitude: event.target.value }) }} />
        </label>
        <label className="app-field">{tr('خط الطول', 'Longitude')} <span className="app-field-hint">{tr('اختياري', 'Optional')}</span>
          <input name="longitude" inputMode="decimal" dir="ltr" readOnly={locating}
            value={point.longitude} onChange={event => { clearSuggestedAddress(); setPoint({ ...point, longitude: event.target.value }) }} />
        </label>
        <div className="app-field-wide">
          <button type="button" className="app-btn app-btn-ghost app-locate" disabled={locating} onClick={() => { void locate() }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
            {locating ? tr('جارٍ تحديد الموقع…', 'Finding your location…') : tr('استخدم موقعي الحالي', 'Use my current location')}
          </button>
          <p className="app-field-hint">{tr('يستخدم Photon إحداثياتك للعثور على العنوان.', 'Photon uses your coordinates to find the address.')} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></p>
        </div>
      </div>
      {error && <p className="alert alert--warning" role="status">{error}</p>}
    </fieldset>
  )
}
