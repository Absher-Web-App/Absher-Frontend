import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '../../app/providers/session'
import { queryKeys } from '../../shared/lib/queryKeys'
import {
  getDemoStore,
  getMyOffersDemoScenario,
  myOffersDemoScenarios,
  setMyOffersDemoScenario,
  type MyOffersDemoScenario,
} from './myOffers.mock'

// mocks/auth.ts reads this key on refresh to restore the mock session's role.
function switchMockRole(role: 'provider' | 'client') {
  sessionStorage.setItem('absher-mock-role', role)
  window.location.reload()
}

export default function MyOffersDemoControls({ postId }: { postId?: string }) {
  const session = useSession()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const refetchAll = () => queryClient.resetQueries({ queryKey: queryKeys.providerRoot })

  // Lists which cached provider queries still hold client contact (PFE2-07 demo).
  function describeCachedContacts() {
    const holders = queryClient.getQueryCache().findAll({ queryKey: queryKeys.providerRoot }).flatMap(query => {
      const data = query.state.data as { items?: { id: string, clientContact: unknown }[], jobs?: { offerId: string, clientContact: unknown }[] } | undefined
      const ids = [
        ...(data?.items ?? []).filter(o => o.clientContact).map(o => o.id),
        ...(data?.jobs ?? []).filter(j => j.clientContact).map(j => j.offerId),
      ]
      return ids.length ? [`${JSON.stringify(query.queryKey.slice(3))}: ${ids.join(', ')}`] : []
    })
    return holders.length
      ? `Cached client contact (offer IDs only, no values shown): ${holders.join(' | ')}`
      : 'No client contact is held anywhere in the provider cache.'
  }

  // Change the mock backend WITHOUT refetching, like a client acting on another device.
  function simulate(action: 'simulateClientCancel' | 'simulateClientComplete', what: string) {
    if (!postId) return
    const result = getDemoStore()?.[action](postId)
    setNote(result === 'locked'
      ? 'The mock client tried to cancel, but the backend refused (409): the job is in progress, so cancelling is locked.'
      : result
        ? `The mock client ${what} this job. Your screen was NOT refreshed. Now try an action, or click Refresh.`
        : 'This job is not active in the current scenario.')
  }

  return (
    <details open>
      <summary>Development scenarios</summary>
      <p>
        Mock session: <strong>{session.status === 'authenticated' ? session.user.role : session.status}</strong>{' '}
        {isProvider
          ? <button type="button" onClick={() => switchMockRole('client')}>Switch back to mock client</button>
          : <button type="button" onClick={() => switchMockRole('provider')}>Use mock provider session</button>}
      </p>
      <p>
        <label>
          Backend scenario{' '}
          <select defaultValue={getMyOffersDemoScenario()} onChange={event => {
            setMyOffersDemoScenario(event.target.value as MyOffersDemoScenario)
            // Drop cached data so every provider screen refetches from the new scenario.
            void refetchAll()
          }}>
            {Object.entries(myOffersDemoScenarios).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>{' '}
        <button type="button" onClick={() => { getDemoStore()?.reset(); setNote(''); void refetchAll() }}>Reset scenario data</button>
      </p>
      {postId && (
        <p>
          <button type="button" onClick={() => simulate('simulateClientCancel', 'cancelled')}>Simulate: client cancels this job</button>{' '}
          <button type="button" onClick={() => simulate('simulateClientComplete', 'completed')}>Simulate: client completes this job</button>
        </p>
      )}
      <p>
        <button type="button" onClick={() => {
          const settled = getDemoStore()?.settleQueuedReleases() ?? 0
          setNote(settled
            ? `The mock backend released ${settled} queued payment(s). Your screen was NOT refreshed; click Refresh.`
            : 'No queued releases. Complete a job first (Simulate: client completes this job).')
        }}>Simulate: backend settles queued releases</button>{' '}
        <button type="button" onClick={() => setNote(describeCachedContacts())}>Inspect cache: client contacts</button>
      </p>
      {note && <p role="status">{note}</p>}
    </details>
  )
}
