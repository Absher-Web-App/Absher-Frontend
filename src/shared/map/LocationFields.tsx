import { useState } from 'react'
import { browserLocation, type MapAdapter } from './location'

type LocationFieldsProps = {
  adapter?: MapAdapter
  locating: boolean
  onLocatingChange: (locating: boolean) => void
}

export function LocationFields({ adapter = browserLocation, locating, onLocatingChange }: LocationFieldsProps) {
  const [point, setPoint] = useState({ latitude: '', longitude: '' })
  const [error, setError] = useState('')

  async function locate() {
    onLocatingChange(true)
    setError('')
    try {
      const coords = await adapter.getPoint()
      setPoint({ latitude: coords.latitude.toFixed(6), longitude: coords.longitude.toFixed(6) })
    } catch {
      setError('Location is unavailable. Enter coordinates manually or leave them blank.')
    } finally {
      onLocatingChange(false)
    }
  }

  return (
    <fieldset>
      <legend>Service location</legend>
      <p><label>City <input name="city" required /></label></p>
      <p><label>Area <input name="area" required /></label></p>
      <p><label>Exact address (optional) <input name="exact_address" /></label></p>
      <p><label>Latitude (optional) <input name="latitude" inputMode="decimal" readOnly={locating}
        value={point.latitude} onChange={event => setPoint({ ...point, latitude: event.target.value })} /></label></p>
      <p><label>Longitude (optional) <input name="longitude" inputMode="decimal" readOnly={locating}
        value={point.longitude} onChange={event => setPoint({ ...point, longitude: event.target.value })} /></label></p>
      <button type="button" disabled={locating} onClick={() => { void locate() }}>
        {locating ? 'Finding location…' : 'Use my location'}
      </button>
      {error && <p className="alert alert--warning" role="status">{error}</p>}
    </fieldset>
  )
}
