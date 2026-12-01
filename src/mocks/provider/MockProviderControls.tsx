import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useProviderAccountId } from '../../features/provider/providerSession'
import { queryKeys } from '../../shared/lib/queryKeys'
import { getProviderDatabase } from './runtime'
import { providerScenarios, type ProviderScenario } from './scenarios'

export default function MockProviderControls() {
  const accountId = useProviderAccountId()
  const cache = useQueryClient()
  const [scenario, setScenario] = useState<ProviderScenario>('normal')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function select(value: ProviderScenario) {
    setPending(true)
    setError('')
    try {
      await cache.cancelQueries({ queryKey: queryKeys.providerAccount(accountId) })
      getProviderDatabase(accountId).setScenario(value)
      setScenario(value)
      await cache.invalidateQueries({ queryKey: queryKeys.providerAccount(accountId) })
    } catch { setError('Could not change the development scenario.') }
    finally { setPending(false) }
  }
  return <details>
    <summary>Development scenarios</summary>
    <p>Changing scenarios resets the mock profile and offers. Offer scenarios target the first sample post.</p>
    <label htmlFor="provider-scenario">Scenario</label>{' '}
    <select id="provider-scenario" value={scenario} disabled={pending} onChange={event => void select(event.target.value as ProviderScenario)}>
      {Object.entries(providerScenarios).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
    {error && <p role="alert">{error}</p>}
  </details>
}
