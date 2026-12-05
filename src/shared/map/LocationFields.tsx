import { useState, type ReactNode } from 'react'
import { browserLocation, type MapAdapter } from './location'

type LocationFieldsProps = {
  adapter?: MapAdapter
  locating: boolean
  onLocatingChange: (locating: boolean) => void
  /** Legend content; defaults to the plain title. */
  legend?: ReactNode
  disabled?: boolean
}

export function LocationFields({ adapter = browserLocation, locating, onLocatingChange, legend = 'موقع الخدمة', disabled = false }: LocationFieldsProps) {
  const [point, setPoint] = useState({ latitude: '', longitude: '' })
  const [error, setError] = useState('')

  async function locate() {
    onLocatingChange(true)
    setError('')
    try {
      const coords = await adapter.getPoint()
      setPoint({ latitude: coords.latitude.toFixed(6), longitude: coords.longitude.toFixed(6) })
    } catch {
      setError('تعذّر تحديد موقعك. أدخل الإحداثيات يدويًا أو اتركها فارغة.')
    } finally {
      onLocatingChange(false)
    }
  }

  return (
    <fieldset className="app-form-section" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="app-fields">
        <label className="app-field">المدينة <input name="city" required autoComplete="address-level2" /></label>
        <label className="app-field">المنطقة أو الحي <input name="area" required autoComplete="address-level3" /></label>
        <label className="app-field app-field-wide">
          العنوان التفصيلي <span className="app-field-hint">اختياري، ويظهر فقط للمزوّد الذي تختاره.</span>
          <input name="exact_address" autoComplete="street-address" />
        </label>
        <label className="app-field">خط العرض <span className="app-field-hint">اختياري</span>
          <input name="latitude" inputMode="decimal" dir="ltr" readOnly={locating}
            value={point.latitude} onChange={event => setPoint({ ...point, latitude: event.target.value })} />
        </label>
        <label className="app-field">خط الطول <span className="app-field-hint">اختياري</span>
          <input name="longitude" inputMode="decimal" dir="ltr" readOnly={locating}
            value={point.longitude} onChange={event => setPoint({ ...point, longitude: event.target.value })} />
        </label>
        <div className="app-field-wide">
          <button type="button" className="app-btn app-btn-ghost app-locate" disabled={locating} onClick={() => { void locate() }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
            </svg>
            {locating ? 'جارٍ تحديد الموقع…' : 'استخدم موقعي الحالي'}
          </button>
        </div>
      </div>
      {error && <p className="alert alert--warning" role="status">{error}</p>}
    </fieldset>
  )
}
