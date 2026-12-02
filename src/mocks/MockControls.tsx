import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { getSession } from '../features/auth/session'
import type { JobLifecyclePost } from '../features/client/jobs/jobs.types'
import { queryKeys } from '../shared/lib/queryKeys'
import { getMockDatabase } from './runtime'
import { mockOfferPostIds } from './scenarios'

export default function MockControls({ post, disabled = false }: { post?: JobLifecyclePost; disabled?: boolean }) {
  const cache = useQueryClient()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  async function run(action: () => void) {
    setError('')
    try {
      action()
      const session = getSession()
      if (session.status === 'authenticated') await cache.invalidateQueries({ queryKey: queryKeys.client(session.user.id) })
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not update sample data.') }
  }
  return <details><summary>Development scenarios</summary><fieldset disabled={disabled}>
    <legend>Mock data controls</legend>
    {post?.status === 'open' && !post.isExpired && <button onClick={() => { void run(() => getMockDatabase().addOffers(post.id)) }}>Add sample offers</button>}
    {post?.status === 'assigned' && <button onClick={() => { void run(() => getMockDatabase().advanceJob(post.id, 'on_the_way')) }}>Simulate provider departure</button>}
    {post?.status === 'on_the_way' && <button onClick={() => { void run(() => getMockDatabase().advanceJob(post.id, 'in_progress')) }}>Simulate work started</button>}
    {post && <button onClick={() => { void run(() => getMockDatabase().confirmSettlement(post.id)) }}>Confirm mock settlement</button>}
    <label>Open a sample scenario <select defaultValue="" onChange={event => {
      const id = event.target.value
      if (id) void run(() => { getMockDatabase().loadScenarios(); navigate('/client/posts/' + encodeURIComponent(id)) })
    }}><option value="" disabled>Choose a scenario</option>{Object.entries(mockOfferPostIds).map(([label, id]) => <option key={id} value={id}>{label}</option>)}</select></label>
    {error && <p role="alert">{error}</p>}
  </fieldset></details>
}
