import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { restoreSession } from '../../features/auth/session'
import type { Role } from '../../features/auth/auth.types'
import { useSession } from '../providers/session'

export function RequireRole({ role }: { role: Role }) {
  const session = useSession()
  const location = useLocation()

  if (session.status === 'loading') {
    return <main><p role="status">Checking your session…</p></main>
  }

  const returnTo = location.pathname + location.search + location.hash
  if (session.status === 'unavailable') {
    return (
      <main>
        <p role="alert">We could not check your session.</p>
        <button type="button" onClick={() => { void restoreSession() }}>Try again</button>{' '}
        <Link to="/login" state={{ returnTo }}>Log in</Link>
      </main>
    )
  }

  if (session.status === 'guest') {
    return <Navigate to="/login" replace state={{ returnTo }} />
  }

  if (session.user.role !== role) {
    return <Navigate to="/access-denied" replace />
  }

  return <Outlet />
}
