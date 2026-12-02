import { useState } from 'react'
import { useMatch } from 'react-router'
import { myOffersDemoScenarios } from './myOffers.mock'
import { useQueryClient } from '@tanstack/react-query'
import { useProviderAccountId } from '../../features/provider/useProviderAccountId'
import { queryKeys } from '../../shared/lib/queryKeys'
import { getProviderDatabase } from './runtime'
import { providerScenarios, type ProviderScenario } from './scenarios'

export default function MockProviderControls() {
  const accountId = useProviderAccountId()
  const cache = useQueryClient()
  const db = getProviderDatabase(accountId)
  const [scenario, setScenario] = useState(db.getScenario)
  const [history, setHistory] = useState(db.getHistoryScenario)
  const [note, setNote] = useState('')
  const job = useMatch('/provider/jobs/:postId')
  const postId = job?.params.postId
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function apply(change: () => void) {
    setPending(true)
    setError('')
    try {
      await cache.cancelQueries({ queryKey: queryKeys.providerAccount(accountId) })
      change()
      setScenario(db.getScenario())
      setHistory(db.getHistoryScenario())
      await cache.invalidateQueries({ queryKey: queryKeys.providerAccount(accountId) })
    } catch { setError('Could not change the development scenario.') }
    finally { setPending(false) }
  }
  return <details>
    <summary>Development scenarios</summary>
    <p>Changing scenarios resets the mock profile and offers. Offer scenarios target the first sample post.</p>
    <label htmlFor="provider-scenario">Scenario</label>{' '}
    <select id="provider-scenario" value={scenario} disabled={pending} onChange={event => { const next = event.target.value as ProviderScenario; void apply(() => db.setScenario(next)) }}>
      {Object.entries(providerScenarios).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
    <p><label>Offer history scenario{' '}
      <select value={history} disabled={pending} onChange={event => { const next = event.target.value as keyof typeof myOffersDemoScenarios; void apply(() => db.setHistoryScenario(next)) }}>
        {Object.entries(myOffersDemoScenarios).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label></p>
    <button type="button" disabled={pending} onClick={() => void apply(() => db.setScenario('normal'))}>Reset scenario data</button>{' '}
    <button type="button" disabled={pending} onClick={() => void apply(() => setNote(db.simulateAcceptance() ? 'Client accepted the submitted offer.' : 'Submit an eligible offer first.'))}>Simulate client accepting newest bid</button>{' '}
    {postId && <>
      <button type="button" onClick={() => setNote('Client cancellation: ' + String(db.simulateClientCancel(postId)) + '. Refresh to reconcile.')}>Simulate client cancellation</button>{' '}
      <button type="button" onClick={() => setNote(db.simulateClientComplete(postId) ? 'Client completed the job. Refresh to reconcile.' : 'Job unavailable.')}>Simulate client completion</button>{' '}
    </>}
    <button type="button" disabled={pending} onClick={() => void apply(() => setNote('Payments settled: ' + db.settleQueuedReleases()))}>Settle queued payments</button>
    {note && <p role="status">{note}</p>}
    {error && <p role="alert">{error}</p>}
  </details>
}
