import { useRef, useState } from 'react'
import { useIsMutating, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { useSession } from '../app/providers/session'
import { previewDemoRole } from '../features/auth/session'
import { getRoleHome } from '../features/auth/returnTo'
import { resetDemoMarketplace } from './demoWorld'

export default function DemoToolbar() {
  const session = useSession()
  const cache = useQueryClient()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const locked = useRef(false)
  const mutationsPending = useIsMutating() > 0
  const [message, setMessage] = useState('')
  async function switchRole(role: 'client' | 'provider', reset = false) {
    if (locked.current || mutationsPending) return
    locked.current = true
    setBusy(true)
    setMessage('')
    try {
      await cache.cancelQueries()
      if (reset) resetDemoMarketplace()
      await previewDemoRole(role)
      cache.clear()
      navigate(getRoleHome(role), { replace: true })
      if (reset) setMessage('Demo data reset.')
    } catch { setMessage('Could not change the demo. Try again.') }
    finally { locked.current = false; setBusy(false) }
  }
  const role = session.status === 'authenticated' ? session.user.role : null
  return <aside className="demo-toolbar" aria-label="Development demo controls">
    <strong>Demo preview — no real accounts or payments</strong>
    <p>Use sample information. Client-created requests are shared between these previews until reset or page reload.</p>
    <button type="button" disabled={busy || mutationsPending || role === 'client'} onClick={() => { void switchRole('client') }}>Preview as client</button>{' '}
    <button type="button" disabled={busy || mutationsPending || role === 'provider'} onClick={() => { void switchRole('provider') }}>Preview as provider</button>{' '}
    <button type="button" disabled={busy || mutationsPending} onClick={() => {
      if (window.confirm('Reset all client-created demo requests, offers and payments?')) void switchRole(role === 'provider' ? 'provider' : 'client', true)
    }}>Reset demo data</button>
    {message && <p role="status">{message}</p>}
  </aside>
}
